import { DOCUMENT } from '@angular/common';
import { inject, Injectable, signal } from '@angular/core';
import {
	BindingResolver,
	DocumentTemplate,
	FilledDocument,
	IPrintSnapshot,
	IValueContext,
	PrintDocument,
	PrintPageLayout,
	TemplateRepository,
	ValueFormatter,
} from 'document-builder/core';
import { DOCUMENT_BUILDER_CONFIG } from '../../config/data/document-builder-config.data';
import { ElementCatalogService } from '../../elements/services/element-catalog.service';
import { TranslationService } from '../../i18n/services/translation.service';
import { IExportedPdf } from '../interfaces/exported-pdf.interface';
import { ExportError } from '../model/export-error.model';
import { FileDownload } from '../model/file-download.model';
import { FontFaceMatcher } from '../model/font-face-matcher.model';
import { FontInliner } from '../model/font-inliner.model';
import { ImageInliner } from '../model/image-inliner.model';
import { PrintRendererService } from './print-renderer.service';

/**
 * Exports filled documents to PDF without any UI. `snapshot()` builds the
 * self-contained print HTML, `export()` hands it to the host's PDF renderer and
 * `download()` also saves the PDF in the browser. Pass the template version the
 * document was filled from, or leave it out to load it from the template store.
 */
@Injectable({ providedIn: 'root' })
export class DocumentExportService {
	private readonly config = inject(DOCUMENT_BUILDER_CONFIG, { optional: true });
	private readonly catalog = inject(ElementCatalogService);
	private readonly translation = inject(TranslationService);
	private readonly renderer = inject(PrintRendererService);
	private readonly fileDownload = new FileDownload(inject(DOCUMENT));
	private readonly pdfRenderer = this.config?.pdfRenderer ?? null;

	private readonly loadingState = signal(false);
	private readonly errorState = signal<string | null>(null);

	readonly loading = this.loadingState.asReadonly();
	/** Translation key of the last error, or `null`. */
	readonly error = this.errorState.asReadonly();
	/** Whether the host provides a PDF renderer, so documents can become PDFs. */
	readonly available = this.pdfRenderer !== null;

	/** The document's self-contained print HTML. */
	snapshot(document: FilledDocument, template?: DocumentTemplate): Promise<IPrintSnapshot> {
		return this.run(() => this.buildSnapshot(document, template));
	}

	/** The document as a PDF, from the host's renderer. */
	async export(document: FilledDocument, template?: DocumentTemplate): Promise<Blob> {
		const exported = await this.run(() => this.buildPdf(document, template));

		return exported.pdf;
	}

	/**
	 * Exports the document and saves the PDF in the browser, named after the template.
	 * Resolves `false` when it failed; `error` then says why.
	 */
	async download(document: FilledDocument, template?: DocumentTemplate): Promise<boolean> {
		try {
			const exported = await this.run(() => this.buildPdf(document, template));
			const fileName = FileDownload.fileName(
				exported.snapshot.title,
				'pdf',
				this.translation.translate('filler.untitled'),
			);

			this.fileDownload.save(exported.pdf, fileName);

			return true;
		} catch {
			return false;
		}
	}

	/** Runs one export with `loading` set; a failure sets `error` and is thrown again. */
	private async run<T>(work: () => Promise<T>): Promise<T> {
		this.loadingState.set(true);
		this.errorState.set(null);

		try {
			return await work();
		} catch (error) {
			this.errorState.set(DocumentExportService.errorKey(error));
			throw error;
		} finally {
			this.loadingState.set(false);
		}
	}

	private async buildSnapshot(
		document: FilledDocument,
		given: DocumentTemplate | undefined,
	): Promise<IPrintSnapshot> {
		const template = given ?? (await this.loadTemplate(document));

		if (template.id !== document.templateId || template.version !== document.templateVersion) {
			throw new ExportError('export.error.version');
		}

		const layout = new PrintPageLayout(template.pages.map((page) => page.dimensions));
		const printed = await this.renderer.render({
			template,
			document,
			context: this.contextFor(document),
			layout,
		});
		const faces = new FontFaceMatcher(printed.styles.fontFaces).select(printed.fonts);
		const promises: [Promise<readonly string[]>, Promise<string>] = [
			new ImageInliner().inline(printed.root),
			new FontInliner().inline(faces),
		];
		const [, fontCss] = await Promise.all(promises);

		return new PrintDocument({
			title: this.titleOf(template),
			lang: this.translation.locale(),
			dir: this.translation.direction(),
			layout,
			pageCount: template.pages.length,
			fontCss,
			css: printed.styles.css,
			body: printed.root.innerHTML,
		}).toSnapshot();
	}

	/** Checks for a renderer first, so a missing one doesn't wait for the snapshot. */
	private async buildPdf(
		document: FilledDocument,
		template: DocumentTemplate | undefined,
	): Promise<IExportedPdf> {
		const renderer = this.pdfRenderer;

		if (!renderer) {
			throw new ExportError('export.error.noRenderer');
		}

		const snapshot = await this.buildSnapshot(document, template);

		try {
			return { pdf: await renderer.render(snapshot), snapshot };
		} catch {
			throw new ExportError('export.error.render');
		}
	}

	/** The template version the document was filled from, through the template store. */
	private async loadTemplate(document: FilledDocument): Promise<DocumentTemplate> {
		const store = this.config?.templateStore;

		if (!store) {
			throw new ExportError('export.error.noStore');
		}

		try {
			return await new TemplateRepository(store, this.catalog.serializer).load(
				document.templateId,
				document.templateVersion,
			);
		} catch {
			throw new ExportError('export.error.template');
		}
	}

	/** The document's data, formatted for the active locale, as the filler shows it. */
	private contextFor(document: FilledDocument): IValueContext {
		return {
			resolver: new BindingResolver(document.data),
			formatter: new ValueFormatter(this.translation.locale()),
		};
	}

	private titleOf(template: DocumentTemplate): string {
		const name = template.name.trim();

		if (name === '') {
			return this.translation.translate('filler.untitled');
		}

		return name;
	}

	private static errorKey(error: unknown): string {
		if (error instanceof ExportError) {
			return error.key;
		}

		return 'export.error.snapshot';
	}
}
