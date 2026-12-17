import { inject, Injectable, signal } from '@angular/core';
import {
	AddPageCommand,
	Command,
	CompositeCommand,
	DocumentPage,
	RandomIdGenerator,
} from 'document-builder/core';
import { AssetUrlService } from '../../assets/services/asset-url.service';
import { DOCUMENT_BUILDER_CONFIG } from '../../config/data/document-builder-config.data';
import { DESIGNER_DEFAULTS } from '../data/designer-defaults.data';
import { ImportedPageSize } from '../model/imported-page-size.model';
import { DesignerSelectionService } from './designer-selection.service';
import { TemplateEditorService } from './template-editor.service';

/**
 * Imports pages as locked backgrounds: PNG and JPG images, and PDF pages when the host
 * provides a page rasterizer. All pages of one import are one undo step.
 */
@Injectable()
export class PageImportService {
	private static readonly IMAGE_TYPES = ['image/png', 'image/jpeg'];
	private static readonly PDF_TYPE = 'application/pdf';

	private readonly rasterizer =
		inject(DOCUMENT_BUILDER_CONFIG, { optional: true })?.pageRasterizer ?? null;
	private readonly assets = inject(AssetUrlService);
	private readonly editor = inject(TemplateEditorService);
	private readonly selection = inject(DesignerSelectionService);
	private readonly ids = new RandomIdGenerator();
	private readonly importingState = signal(false);
	private readonly errorState = signal<string | null>(null);

	readonly importing = this.importingState.asReadonly();
	/** Translation key of the last import problem, or `null`. */
	readonly error = this.errorState.asReadonly();
	/** Importing needs an asset store for the page images. */
	readonly available = this.assets.available;
	readonly acceptsPdf = this.rasterizer !== null;

	/** Value for the file input's `accept` attribute. */
	get accept(): string {
		const types = [...PageImportService.IMAGE_TYPES];

		if (this.acceptsPdf) {
			types.push(PageImportService.PDF_TYPE);
		}

		return types.join(',');
	}

	async import(files: readonly File[], afterPageId: string | null): Promise<void> {
		const template = this.editor.template();

		if (!template || !this.available || this.importingState()) {
			return;
		}

		this.importingState.set(true);
		this.errorState.set(null);

		try {
			const pages = await this.pagesFrom(files, this.room());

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
	}

	/** Pages for `files`, at most `room` of them. Sets `error` for skipped files. */
	private async pagesFrom(files: readonly File[], room: number): Promise<DocumentPage[]> {
		const pages: DocumentPage[] = [];

		for (const file of files) {
			const left = room - pages.length;

			if (left <= 0) {
				this.errorState.set('designer.import.limit');
				break;
			}

			if (PageImportService.IMAGE_TYPES.includes(file.type)) {
				pages.push(await this.imagePage(file));
			} else if (file.type === PageImportService.PDF_TYPE && this.rasterizer) {
				pages.push(...(await this.pdfPages(file, left)));
			} else {
				this.errorState.set('designer.import.unsupported');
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

	/** How many pages the limits still allow. */
	private room(): number {
		const limit = this.editor.pageLimit();

		if (limit === null) {
			return Number.MAX_SAFE_INTEGER;
		}

		return Math.max(0, limit - this.editor.pages().length);
	}
}
