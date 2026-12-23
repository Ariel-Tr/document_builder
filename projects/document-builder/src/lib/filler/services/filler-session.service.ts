import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import {
	BindingResolver,
	DocumentElement,
	DocumentPage,
	DocumentRepository,
	DocumentTemplate,
	ElementInput,
	FilledDocument,
	IBox,
	IDeviceConfirmationRecord,
	IDocumentProblem,
	IDocumentStore,
	IDocumentSummary,
	IPageDimensions,
	ITemplateStore,
	IValueContext,
	RandomIdGenerator,
	TemplateRepository,
	ValueFormatter,
} from 'document-builder/core';
import { DOCUMENT_BUILDER_CONFIG } from '../../config/data/document-builder-config.data';
import { ElementCatalogService } from '../../elements/services/element-catalog.service';
import { TranslationService } from '../../i18n/services/translation.service';
import { PageGeometry } from '../../shared/model/page-geometry.model';
import { FILLER_DEFAULTS } from '../data/filler-defaults.data';
import { IFillerRequest } from '../interfaces/filler-request.interface';
import { INudge } from '../interfaces/nudge.interface';
import { IOpenedDocument } from '../interfaces/opened-document.interface';
import { FillerOpenError } from '../model/filler-open-error.model';
import { SaveStatus } from '../types/save-status.type';

/**
 * The document open in one filler: the template version it is pinned to, the filled
 * document, and saving it through the host's document store. Every change goes through
 * this service and ticks `revision`, so views that read it redraw. With a document
 * store, a draft saves on its own a second after the last change; opening a document
 * never saves it.
 */
@Injectable()
export class FillerSessionService {
	private readonly config = inject(DOCUMENT_BUILDER_CONFIG, { optional: true });
	private readonly catalog = inject(ElementCatalogService);
	private readonly translation = inject(TranslationService);
	private readonly ids = new RandomIdGenerator();
	private readonly templates = FillerSessionService.templateRepository(
		this.config?.templateStore ?? null,
		this.catalog,
	);
	private readonly documents = FillerSessionService.documentRepository(
		this.config?.documentStore ?? null,
	);
	private readonly savedListeners = new Set<(summary: IDocumentSummary) => void>();
	private openCount = 0;
	private saveTimer: ReturnType<typeof setTimeout> | null = null;
	private saveAgain = false;

	private readonly templateState = signal<DocumentTemplate | null>(null);
	private readonly documentState = signal<FilledDocument | null>(null);
	private readonly revisionState = signal(0);
	private readonly savedRevision = signal(0);
	private readonly loadingState = signal(false);
	private readonly errorState = signal<string | null>(null);
	private readonly saveStatusState = signal<SaveStatus>('idle');

	readonly template = this.templateState.asReadonly();
	readonly document = this.documentState.asReadonly();
	/** Ticks on every change to the document. */
	readonly revision = this.revisionState.asReadonly();
	readonly loading = this.loadingState.asReadonly();
	/** Translation key of the last error, or `null`. */
	readonly error = this.errorState.asReadonly();
	readonly saveStatus = this.saveStatusState.asReadonly();
	/** Whether the host provides a template store, which the filler needs. */
	readonly hasTemplateStore = this.templates !== null;
	/** Whether the host provides a document store, so drafts are saved. */
	readonly hasDocumentStore = this.documents !== null;

	/** The document's data, formatted for the active locale. */
	readonly context = computed<IValueContext>(() => ({
		resolver: new BindingResolver(this.document()?.data ?? {}),
		formatter: new ValueFormatter(this.translation.locale()),
	}));
	readonly pages = computed(() => this.read(() => [...(this.template()?.pages ?? [])]));
	readonly watermarks = computed(() => this.read(() => [...(this.template()?.watermarks ?? [])]));
	/** What still stops Complete, in page order. Empty once the document is completed. */
	readonly problems = computed<readonly IDocumentProblem[]>(() =>
		this.read(() => {
			const template = this.template();
			const document = this.document();

			if (!template || !document || document.isCompleted) {
				return [];
			}

			return document.problems(template, this.context());
		}),
	);
	readonly isCompleted = computed(() => this.read(() => this.document()?.isCompleted ?? false));
	/** ISO timestamp of completion, or `null` for a draft. */
	readonly completedAt = computed(() => this.read(() => this.document()?.completedAt ?? null));
	/** Whether there are changes the document store doesn't have, or that no store kept. */
	readonly hasUnsavedChanges = computed(() => this.revision() !== this.savedRevision());

	constructor() {
		inject(DestroyRef).onDestroy(() => this.clearTimer());
	}

	/** Opens a draft or starts a new document. A later call wins over one still loading. */
	async open(request: IFillerRequest): Promise<void> {
		const count = ++this.openCount;
		const templates = this.templates;

		this.clearTimer();
		this.saveAgain = false;
		this.errorState.set(null);
		this.saveStatusState.set('idle');

		if (!templates) {
			this.errorState.set('filler.error.noStore');

			return;
		}

		this.loadingState.set(true);

		try {
			const opened = await this.load(request, templates);

			if (count === this.openCount) {
				this.templateState.set(opened.template);
				this.documentState.set(opened.document);
				this.revisionState.update((value) => value + 1);
				this.savedRevision.set(this.revisionState());
			}
		} catch (error) {
			if (count === this.openCount) {
				this.templateState.set(null);
				this.documentState.set(null);
				this.errorState.set(FillerSessionService.errorKey(error));
			}
		} finally {
			if (count === this.openCount) {
				this.loadingState.set(false);
			}
		}
	}

	/** The filler's value for an element, or `null`. */
	input(elementId: string): ElementInput | null {
		return this.read(() => this.document()?.input(elementId) ?? null);
	}

	/** The page an element is on, or `null`. */
	pageOf(elementId: string): DocumentPage | null {
		return (
			this.pages().find((page) =>
				page.elements.some((element) => element.id === elementId),
			) ?? null
		);
	}

	/** An element's size in millimetres, where the filler has it now. */
	sizeOf(element: DocumentElement): IPageDimensions {
		const box = this.boxFor(element);
		const page = this.pageOf(element.id)?.dimensions ?? { widthMm: 0, heightMm: 0 };

		return {
			widthMm: (box.width / 100) * page.widthMm,
			heightMm: (box.height / 100) * page.heightMm,
		};
	}

	/** Where an element is now: moved by the filler, or where the designer put it. */
	boxFor(element: DocumentElement): IBox {
		return this.read(() => (this.document()?.boxFor(element) ?? element.box).toJSON());
	}

	setInput(element: DocumentElement, input: ElementInput): void {
		this.change((document) => document.setInput(element, input));
	}

	clearInput(elementId: string): void {
		this.change((document) => document.clearInput(elementId));
	}

	/** Moves or resizes a filler-movable element; it stays inside its movable area. */
	moveElement(element: DocumentElement, box: IBox): void {
		this.change((document) => document.moveElement(element, box));
	}

	/**
	 * Moves a filler-movable element by a step in millimetres, or with `resize` changes its
	 * width and height by it, down to the smallest size. It stays inside its movable area.
	 */
	nudge(element: DocumentElement, nudge: INudge): void {
		const page = this.pageOf(element.id);

		if (!page || !element.common.fillerMovable) {
			return;
		}

		const geometry = PageGeometry.of(page);
		const rect = geometry.toRect(this.boxFor(element));
		const min = FILLER_DEFAULTS.minSizeMm;
		let next = { ...rect, x: rect.x + nudge.dxMm, y: rect.y + nudge.dyMm };

		if (nudge.resize) {
			next = {
				...rect,
				width: Math.max(min, rect.width + nudge.dxMm),
				height: Math.max(min, rect.height + nudge.dyMm),
			};
		}

		this.moveElement(element, geometry.toBox(next).toJSON());
	}

	recordConfirmation(record: IDeviceConfirmationRecord): void {
		this.change((document) => document.recordConfirmation(record));
	}

	/** Calls `listener` after every save. Returns a function that stops it. */
	onSaved(listener: (summary: IDocumentSummary) => void): () => void {
		this.savedListeners.add(listener);

		return () => this.savedListeners.delete(listener);
	}

	/**
	 * Saves the document now. Returns what the store saved, or `null` without a store or
	 * when saving fails (`saveStatus` is then `failed`). A save asked for while one runs
	 * follows it.
	 */
	async save(): Promise<IDocumentSummary | null> {
		const document = this.document();
		const documents = this.documents;

		this.clearTimer();

		if (!documents || !document) {
			return null;
		}

		if (this.saveStatus() === 'saving') {
			this.saveAgain = true;

			return null;
		}

		const saving = this.revision();

		this.saveStatusState.set('saving');

		try {
			// The document is serialised before the first await, so this is what's saved.
			const summary = await documents.save(document);

			if (this.document() === document) {
				if (this.revision() === saving) {
					this.savedRevision.set(saving);
				}

				this.saveStatusState.set('saved');
			}

			for (const listener of this.savedListeners) {
				listener(summary);
			}

			return summary;
		} catch {
			if (this.document() === document) {
				this.saveStatusState.set('failed');
			}

			return null;
		} finally {
			if (this.saveAgain && this.document() === document) {
				this.saveAgain = false;
				void this.save();
			}
		}
	}

	/**
	 * Completes the document and saves it when there is a store. Returns the completed
	 * document, or `null` when something required is missing.
	 */
	async complete(): Promise<FilledDocument | null> {
		const template = this.template();
		const document = this.document();

		if (!template || !document || document.isCompleted) {
			return null;
		}

		this.clearTimer();

		try {
			document.complete(template, this.context());
		} catch {
			this.errorState.set('filler.error.complete');

			return null;
		}

		this.revisionState.update((value) => value + 1);

		if (this.documents) {
			await this.save();
		} else {
			// Without a store the host keeps it from `(completed)`, so nothing is unsaved.
			this.savedRevision.set(this.revision());
		}

		return document;
	}

	private async load(
		request: IFillerRequest,
		templates: TemplateRepository,
	): Promise<IOpenedDocument> {
		const document = await this.loadDraft(request);

		if (document) {
			const template = await FillerSessionService.step('filler.error.load', () =>
				templates.load(document.templateId, document.templateVersion),
			);

			return { template, document };
		}

		const templateId = request.templateId;

		if (templateId === null) {
			throw new FillerOpenError('filler.error.noTemplate');
		}

		const template = await FillerSessionService.step('filler.error.load', () =>
			templates.load(templateId),
		);
		const started = await FillerSessionService.step('filler.error.load', () =>
			FilledDocument.start(template, request.data, this.ids),
		);

		return { template, document: started };
	}

	/** The draft the request names, or `null` to start a new document. */
	private async loadDraft(request: IFillerRequest): Promise<FilledDocument | null> {
		const data = request.document;
		const documentId = request.documentId;

		if (data) {
			return FillerSessionService.step('filler.error.document', () =>
				FilledDocument.fromData(data),
			);
		}

		if (documentId === null) {
			return null;
		}

		const documents = this.documents;

		if (!documents) {
			throw new FillerOpenError('filler.error.noDocumentStore');
		}

		return FillerSessionService.step('filler.error.documentLoad', () =>
			documents.load(documentId),
		);
	}

	private change(apply: (document: FilledDocument) => void): void {
		const document = this.document();

		if (!document || document.isCompleted) {
			return;
		}

		apply(document);
		this.revisionState.update((value) => value + 1);
		this.scheduleSave();
	}

	private scheduleSave(): void {
		if (!this.documents) {
			return;
		}

		this.clearTimer();
		this.saveTimer = setTimeout(() => {
			this.saveTimer = null;
			void this.save();
		}, FILLER_DEFAULTS.autosaveDelayMs);
	}

	private clearTimer(): void {
		if (this.saveTimer !== null) {
			clearTimeout(this.saveTimer);
			this.saveTimer = null;
		}
	}

	/** Runs `read` so that it re-runs whenever the document changes. */
	private read<T>(read: () => T): T {
		this.revision();

		return read();
	}

	/** Runs one step of opening; any failure becomes a `FillerOpenError` with `key`. */
	private static async step<T>(key: string, run: () => T | Promise<T>): Promise<T> {
		try {
			return await run();
		} catch {
			throw new FillerOpenError(key);
		}
	}

	private static errorKey(error: unknown): string {
		if (error instanceof FillerOpenError) {
			return error.key;
		}

		return 'filler.error.load';
	}

	private static templateRepository(
		store: ITemplateStore | null,
		catalog: ElementCatalogService,
	): TemplateRepository | null {
		if (!store) {
			return null;
		}

		return new TemplateRepository(store, catalog.serializer);
	}

	private static documentRepository(store: IDocumentStore | null): DocumentRepository | null {
		if (!store) {
			return null;
		}

		return new DocumentRepository(store);
	}
}
