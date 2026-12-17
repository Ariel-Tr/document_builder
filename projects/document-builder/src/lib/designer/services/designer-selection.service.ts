import { computed, inject, Injectable, signal } from '@angular/core';
import { DocumentElement } from 'document-builder/core';
import { TemplateEditorService } from './template-editor.service';

/** Which elements are selected, and which page new elements go on. */
@Injectable()
export class DesignerSelectionService {
	private readonly editor = inject(TemplateEditorService);
	private readonly idsState = signal<readonly string[]>([]);
	private readonly activePageState = signal<string | null>(null);
	private readonly revealState = signal<string | null>(null);

	/** An element to scroll into view once it is drawn, such as one just added. */
	readonly revealed = this.revealState.asReadonly();

	/** Selected IDs that still exist: undo can take an element away. */
	readonly ids = computed(() => {
		this.editor.revision();

		return this.idsState().filter((id) => this.editor.findElement(id) !== null);
	});

	readonly elements = computed<readonly DocumentElement[]>(() => {
		this.editor.revision();

		return this.ids()
			.map((id) => this.editor.findElement(id))
			.filter((element): element is DocumentElement => element !== null);
	});

	/** The one selected element, or `null` when none or several are selected. */
	readonly single = computed(() => {
		const elements = this.elements();

		if (elements.length !== 1) {
			return null;
		}

		return elements[0];
	});

	/** The page new elements go on: the last one used, or the first page. */
	readonly activePageId = computed(() => {
		const pages = this.editor.pages();
		const active = this.activePageState();

		if (pages.some((page) => page.id === active)) {
			return active;
		}

		return pages[0]?.id ?? null;
	});

	has(id: string): boolean {
		return this.ids().includes(id);
	}

	select(id: string): void {
		this.set([id]);
	}

	/** Adds `id` to the selection, or takes it out if it's already in. */
	toggle(id: string): void {
		if (this.has(id)) {
			this.idsState.set(this.ids().filter((item) => item !== id));

			return;
		}

		this.set([...this.ids(), id]);
	}

	set(ids: readonly string[]): void {
		this.idsState.set(ids);

		const pageId = ids.map((id) => this.editor.pageOf(id)).find((page) => page !== null);

		if (pageId) {
			this.activePageState.set(pageId);
		}
	}

	clear(): void {
		this.idsState.set([]);
	}

	reveal(id: string): void {
		this.revealState.set(id);
	}

	/** Called by the element once it has scrolled into view. */
	revealDone(): void {
		this.revealState.set(null);
	}

	activatePage(pageId: string): void {
		this.activePageState.set(pageId);
	}
}
