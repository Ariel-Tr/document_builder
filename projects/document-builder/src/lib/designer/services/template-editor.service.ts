import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import {
	Command,
	CommandHistory,
	DocumentElement,
	DocumentTemplate,
	ITemplateStore,
	ITemplateVersionInfo,
	RandomIdGenerator,
	TemplateRepository,
	WatermarkElement,
} from 'document-builder/core';
import { DOCUMENT_BUILDER_CONFIG } from '../../config/data/document-builder-config.data';
import { ElementCatalogService } from '../../elements/services/element-catalog.service';

/**
 * The template open in one designer, its undo history, and saving through the host's
 * template store. Every change goes through `execute()` as a command; `revision` ticks
 * on each one, so views that read it redraw.
 */
@Injectable()
export class TemplateEditorService {
	private readonly config = inject(DOCUMENT_BUILDER_CONFIG, { optional: true });
	private readonly catalog = inject(ElementCatalogService);
	private readonly ids = new RandomIdGenerator();
	private readonly repository = TemplateEditorService.repositoryFor(
		this.config?.templateStore ?? null,
		this.catalog,
	);
	private history = new CommandHistory();
	private stopListening: () => void = () => undefined;

	private readonly templateState = signal<DocumentTemplate | null>(null);
	private readonly revisionState = signal(0);
	private readonly savedRevision = signal(0);
	private readonly loadingState = signal(false);
	private readonly savingState = signal(false);
	private readonly errorState = signal<string | null>(null);

	readonly template = this.templateState.asReadonly();
	/** Ticks on every change to the template. */
	readonly revision = this.revisionState.asReadonly();
	readonly loading = this.loadingState.asReadonly();
	readonly saving = this.savingState.asReadonly();
	/** Translation key of the last error, or `null`. */
	readonly error = this.errorState.asReadonly();
	/** Whether the host provides a template store. */
	readonly hasStore = this.repository !== null;
	/** The host's page limit from `provideDocumentBuilder()`. */
	readonly hostPageLimit = this.config?.pageLimit ?? null;

	readonly hasUnsavedChanges = computed(() => this.revision() !== this.savedRevision());
	readonly canUndo = computed(() => this.read(() => this.history.canUndo));
	readonly canRedo = computed(() => this.read(() => this.history.canRedo));
	readonly undoLabelKey = computed(() => this.read(() => this.history.undoLabelKey));
	readonly redoLabelKey = computed(() => this.read(() => this.history.redoLabelKey));
	readonly pages = computed(() => this.read(() => [...(this.template()?.pages ?? [])]));
	readonly watermarks = computed(() => this.read(() => [...(this.template()?.watermarks ?? [])]));
	readonly pageLimit = computed(() =>
		this.read(() => this.template()?.effectivePageLimit(this.hostPageLimit) ?? null),
	);

	constructor() {
		inject(DestroyRef).onDestroy(() => this.stopListening());
	}

	/** Opens a stored template, or a new blank one for `null`. */
	async open(templateId: string | null): Promise<void> {
		this.errorState.set(null);

		if (templateId === null) {
			this.replace(DocumentTemplate.blank(this.ids));

			return;
		}

		if (!this.repository) {
			this.errorState.set('designer.error.noStore');

			return;
		}

		this.loadingState.set(true);

		try {
			this.replace(await this.repository.load(templateId));
		} catch {
			this.errorState.set('designer.error.load');
		} finally {
			this.loadingState.set(false);
		}
	}

	execute(command: Command): void {
		this.history.execute(command);
	}

	/** Ends the current gesture, so the next change is a new undo step. */
	seal(): void {
		this.history.seal();
	}

	undo(): void {
		this.history.undo();
	}

	redo(): void {
		this.history.redo();
	}

	findElement(id: string): DocumentElement | null {
		const template = this.template();

		return template?.findElement(id)?.element ?? template?.findWatermark(id) ?? null;
	}

	/** The page an element is on, or `null` for a watermark. */
	pageOf(id: string): string | null {
		return this.template()?.findElement(id)?.page.id ?? null;
	}

	isWatermark(element: DocumentElement): element is WatermarkElement {
		return element instanceof WatermarkElement;
	}

	/** Saves a new version. Returns `null` and sets `error` when the store fails. */
	async save(): Promise<ITemplateVersionInfo | null> {
		const template = this.template();

		if (!template || !this.repository || this.savingState()) {
			return null;
		}

		this.savingState.set(true);
		this.errorState.set(null);

		try {
			// The template is serialised before the first await, so this is what's saved.
			const saving = this.revision();
			const info = await this.repository.save(template);
			const current = this.revision();

			// Saving sets a new version number on the template; tick so views showing it update.
			this.revisionState.set(current + 1);

			// Changes made while saving aren't in the saved version, so they stay unsaved.
			if (current === saving) {
				this.savedRevision.set(current + 1);
			}

			return info;
		} catch {
			this.errorState.set('designer.error.save');

			return null;
		} finally {
			this.savingState.set(false);
		}
	}

	/** Every saved version of the open template, oldest first. */
	async versions(): Promise<readonly ITemplateVersionInfo[]> {
		const template = this.template();

		if (!template || !this.repository || template.version === 0) {
			return [];
		}

		try {
			return await this.repository.versions(template.id);
		} catch {
			this.errorState.set('designer.error.versions');

			return [];
		}
	}

	/** Saves an earlier version as the newest one and opens it. Unsaved changes are dropped. */
	async restore(version: number): Promise<ITemplateVersionInfo | null> {
		const current = this.template();

		if (!current || !this.repository) {
			return null;
		}

		this.loadingState.set(true);
		this.errorState.set(null);

		try {
			const template = await this.repository.load(current.id, version);
			const info = await this.repository.save(template);
			this.replace(template);

			return info;
		} catch {
			this.errorState.set('designer.error.restore');

			return null;
		} finally {
			this.loadingState.set(false);
		}
	}

	/** Runs `read` so that it re-runs whenever the template changes. */
	private read<T>(read: () => T): T {
		this.revision();

		return read();
	}

	private replace(template: DocumentTemplate): void {
		this.stopListening();
		this.history = new CommandHistory();
		this.stopListening = this.history.subscribe(() =>
			this.revisionState.update((value) => value + 1),
		);
		this.templateState.set(template);
		this.revisionState.update((value) => value + 1);
		this.savedRevision.set(this.revisionState());
	}

	private static repositoryFor(
		store: ITemplateStore | null,
		catalog: ElementCatalogService,
	): TemplateRepository | null {
		if (!store) {
			return null;
		}

		return new TemplateRepository(store, catalog.serializer);
	}
}
