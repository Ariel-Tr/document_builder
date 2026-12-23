import { inject, Injectable, signal } from '@angular/core';
import {
	AddPageCommand,
	Command,
	CompositeCommand,
	DocumentPage,
	RandomIdGenerator,
} from 'document-builder/core';
import { IVerifiedFile } from '../../assets/interfaces/verified-file.interface';
import { AssetUrlService } from '../../assets/services/asset-url.service';
import { UploadPolicyService } from '../../assets/services/upload-policy.service';
import { FileKind } from '../../assets/types/file-kind.type';
import { DOCUMENT_BUILDER_CONFIG } from '../../config/data/document-builder-config.data';
import { DESIGNER_DEFAULTS } from '../data/designer-defaults.data';
import { ImportedPageSize } from '../model/imported-page-size.model';
import { DesignerSelectionService } from './designer-selection.service';
import { TemplateEditorService } from './template-editor.service';

/**
 * Imports pages as locked backgrounds: PNG and JPG images, and PDF pages when the host
 * provides a page rasterizer. Files are checked first (format and size); refused ones
 * are listed in `rejected`. All pages of one import are one undo step.
 */
@Injectable()
export class PageImportService {
	private readonly rasterizer =
		inject(DOCUMENT_BUILDER_CONFIG, { optional: true })?.pageRasterizer ?? null;
	private readonly assets = inject(AssetUrlService);
	private readonly uploads = inject(UploadPolicyService);
	private readonly editor = inject(TemplateEditorService);
	private readonly selection = inject(DesignerSelectionService);
	private readonly ids = new RandomIdGenerator();
	private readonly importingState = signal(false);
	private readonly errorState = signal<string | null>(null);
	private readonly rejectedState = signal<readonly string[]>([]);

	readonly importing = this.importingState.asReadonly();
	/** Translation key of the last import problem, or `null`. */
	readonly error = this.errorState.asReadonly();
	/** Messages naming the files the last import refused (wrong format or too large). */
	readonly rejected = this.rejectedState.asReadonly();
	/** Importing needs an asset store for the page images. */
	readonly available = this.assets.available;
	readonly acceptsPdf = this.rasterizer !== null;
	/** The formats that can be imported: PDF only with a rasterizer. */
	readonly kinds: readonly FileKind[] = PageImportService.kindsFor(this.acceptsPdf);
	/** Value for the file input's `accept` attribute. */
	readonly accept = this.uploads.accept(this.kinds);
	/** The formats as text, such as `PNG or JPG`. */
	readonly typeLabels = this.uploads.labels(this.kinds);
	readonly maxSizeMb = this.uploads.maxSizeMb;

	async import(files: readonly File[], afterPageId: string | null): Promise<void> {
		const template = this.editor.template();

		if (!template || !this.available || this.importingState()) {
			return;
		}

		this.importingState.set(true);
		this.errorState.set(null);
		this.rejectedState.set([]);

		try {
			const check = await this.uploads.check(files, this.kinds);
			this.rejectedState.set(this.uploads.describe(check.rejections, this.kinds));

			const pages = await this.pagesFrom(check.accepted, this.room());

			if (pages.length === 0) {
				return;
			}

			let index = template.pages.length;

			if (afterPageId) {
				index = template.pageIndex(afterPageId) + 1;
			}

			const commands: Command[] = pages.map(
				(page, offset) =>
					new AddPageCommand(template, page, index + offset, this.editor.hostPageLimit),
			);

			this.editor.execute(new CompositeCommand(commands, 'command.importPages'));
			this.editor.seal();
			this.selection.clear();
			this.selection.activatePage(pages[0].id);
		} catch {
			this.errorState.set('designer.import.failed');
		} finally {
			this.importingState.set(false);
		}
	}

	clearError(): void {
		this.errorState.set(null);
		this.rejectedState.set([]);
	}

	/** Pages for `files`, at most `room` of them. Sets `error` when the limit cuts it short. */
	private async pagesFrom(
		files: readonly IVerifiedFile[],
		room: number,
	): Promise<DocumentPage[]> {
		const pages: DocumentPage[] = [];

		for (const { file, kind } of files) {
			const left = room - pages.length;

			if (left <= 0) {
				this.errorState.set('designer.import.limit');
				break;
			}

			if (kind === 'pdf') {
				pages.push(...(await this.pdfPages(file, left)));
			} else {
				pages.push(await this.imagePage(file));
			}
		}

		return pages;
	}

	private async imagePage(file: File): Promise<DocumentPage> {
		const bitmap = await createImageBitmap(file);
		const spec = ImportedPageSize.fromPixels(bitmap.width, bitmap.height);
		bitmap.close();

		const asset = await this.assets.upload(file);

		return new DocumentPage({ id: this.ids.next(), ...spec, backgroundAssetId: asset.id });
	}

	private async pdfPages(file: File, room: number): Promise<DocumentPage[]> {
		const rendered = await this.rasterizer?.rasterize(file, {
			maxPages: Math.min(room, DESIGNER_DEFAULTS.importMaxPages),
			dpi: DESIGNER_DEFAULTS.importDpi,
		});
		const base = file.name.replace(/\.pdf$/i, '');
		const pages: DocumentPage[] = [];

		for (const [index, page] of (rendered ?? []).slice(0, room).entries()) {
			const type = page.image.type || 'image/png';
			const image = new File([page.image], `${base}-${index + 1}.png`, { type });
			const asset = await this.assets.upload(image);

			pages.push(
				new DocumentPage({
					id: this.ids.next(),
					format: 'custom',
					customSize: { widthMm: page.widthMm, heightMm: page.heightMm },
					backgroundAssetId: asset.id,
				}),
			);
		}

		return pages;
	}

	private static kindsFor(acceptsPdf: boolean): readonly FileKind[] {
		if (acceptsPdf) {
			return ['pdf', 'png', 'jpeg'];
		}

		return ['png', 'jpeg'];
	}

	/** How many pages the limits still allow. */
	private room(): number {
		const limit = this.editor.pageLimit();

		if (limit === null) {
			return Number.MAX_SAFE_INTEGER;
		}

		return Math.max(0, limit - this.editor.pages().length);
	}
}
