import { DOCUMENT } from '@angular/common';
import { DestroyRef, inject, Injectable, signal } from '@angular/core';
import { DocumentElement } from 'document-builder/core';
import { DESIGNER_DEFAULTS } from '../data/designer-defaults.data';
import { IPageHit } from '../interfaces/page-hit.interface';
import { IPaletteDrag } from '../interfaces/palette-drag.interface';
import { IPalettePress } from '../interfaces/palette-press.interface';
import { IPoint } from '../../shared/interfaces/point.interface';
import { ElementSpot } from '../model/element-spot.model';
import { PageGeometry } from '../../shared/model/page-geometry.model';
import { PaletteItem } from '../types/palette-item.type';
import { DesignerActionsService } from './designer-actions.service';
import { DesignerSelectionService } from './designer-selection.service';
import { DesignerViewportService } from './designer-viewport.service';
import { TemplateEditorService } from './template-editor.service';

/**
 * Drags palette items onto a page with our own pointer handling. A press listens on the
 * whole document until the pointer is released, so the drag ends wherever that happens.
 * Pages mark their sheet with `data-page-id`, which is how a drop finds its page.
 */
@Injectable()
export class PaletteDragService {
	private readonly document = inject(DOCUMENT);
	private readonly actions = inject(DesignerActionsService);
	private readonly editor = inject(TemplateEditorService);
	private readonly selection = inject(DesignerSelectionService);
	private readonly viewport = inject(DesignerViewportService);

	private press: IPalettePress | null = null;
	private clickBlocked = false;
	private readonly listeners: readonly [string, (event: Event) => void][] = [
		['pointermove', (event) => this.onMove(event)],
		['pointerup', (event) => this.onUp(event)],
		['pointercancel', () => this.cancel()],
		['keydown', (event) => this.onKey(event)],
	];
	private readonly onBlur = (): void => this.cancel();

	/** The drag in progress, once the pointer has moved far enough to count as one. */
	readonly drag = signal<IPaletteDrag | null>(null);

	constructor() {
		inject(DestroyRef).onDestroy(() => this.cancel());
	}

	/** A pointer went down on a palette item. */
	start(item: PaletteItem, event: PointerEvent): void {
		if (event.button !== 0) {
			return;
		}

		this.cancel();
		this.clickBlocked = false;
		this.press = {
			item,
			pointerId: event.pointerId,
			x: event.clientX,
			y: event.clientY,
			element: null,
		};

		for (const [type, listener] of this.listeners) {
			this.document.addEventListener(type, listener, true);
		}

		this.document.defaultView?.addEventListener('blur', this.onBlur);
	}

	/** Ends the press or drag without adding anything. */
	cancel(): void {
		for (const [type, listener] of this.listeners) {
			this.document.removeEventListener(type, listener, true);
		}

		this.document.defaultView?.removeEventListener('blur', this.onBlur);
		this.press = null;
		this.drag.set(null);
	}

	/**
	 * Whether a click on a palette item should add it. Not right after a drag: the drag
	 * already added it, or was let go away from a page.
	 */
	allowsClick(): boolean {
		return !this.clickBlocked;
	}

	private onMove(event: Event): void {
		const press = this.press;

		if (!(event instanceof PointerEvent) || !press || event.pointerId !== press.pointerId) {
			return;
		}

		// The button was released where the document didn't hear it.
		if ((event.buttons & 1) === 0) {
			this.cancel();

			return;
		}

		const distance = Math.hypot(event.clientX - press.x, event.clientY - press.y);

		if (!press.element && distance < DESIGNER_DEFAULTS.dragThresholdPx) {
			return;
		}

		press.element ??= this.actions.createItem(press.item);
		this.drag.set(this.preview(press.element, event.clientX, event.clientY));
	}

	private onUp(event: Event): void {
		const press = this.press;

		if (!(event instanceof PointerEvent) || !press || event.pointerId !== press.pointerId) {
			return;
		}

		const dragged = press.element !== null;
		this.cancel();

		if (!dragged) {
			return;
		}

		// The click that follows a drag must not add the item a second time.
		this.blockClick();

		const hit = this.pageAt(event.clientX, event.clientY);

		if (hit) {
			this.actions.addItem(
				press.item,
				hit.page.id,
				this.pointOn(hit, event.clientX, event.clientY),
			);
		}
	}

	private onKey(event: Event): void {
		if (event instanceof KeyboardEvent && event.key === 'Escape' && this.drag()) {
			event.preventDefault();
			event.stopPropagation();
			this.cancel();
			this.blockClick();
		}
	}

	/** Blocks clicks until the current event has been handled. */
	private blockClick(): void {
		this.clickBlocked = true;
		setTimeout(() => {
			this.clickBlocked = false;
		});
	}

	/** Where the element would land: on the page under the pointer, or centred on it. */
	private preview(element: DocumentElement, x: number, y: number): IPaletteDrag {
		const hit = this.pageAt(x, y);

		if (hit) {
			const geometry = PageGeometry.of(hit.page);
			const pxPerMm = hit.sheet.width / geometry.widthMm;
			const placed = ElementSpot.dropped(
				geometry.toRect(element.box),
				this.pointOn(hit, x, y),
				geometry,
				this.viewport.grid(),
			);

			return {
				element,
				x: hit.sheet.left + placed.x * pxPerMm,
				y: hit.sheet.top + placed.y * pxPerMm,
				widthMm: placed.width,
				heightMm: placed.height,
				scale: pxPerMm / DESIGNER_DEFAULTS.pxPerMm,
				overPage: true,
			};
		}

		const template = this.editor.template();
		const page = template?.findPage(this.selection.activePageId() ?? '') ?? template?.pages[0];
		let geometry = new PageGeometry(210, 297);

		if (page) {
			geometry = PageGeometry.of(page);
		}

		const rect = geometry.toRect(element.box);
		const scale = this.viewport.scale();
		const pxPerMm = scale * DESIGNER_DEFAULTS.pxPerMm;

		return {
			element,
			x: x - (rect.width * pxPerMm) / 2,
			y: y - (rect.height * pxPerMm) / 2,
			widthMm: rect.width,
			heightMm: rect.height,
			scale,
			overPage: false,
		};
	}

	private pageAt(x: number, y: number): IPageHit | null {
		const sheet = this.document
			.elementsFromPoint(x, y)
			.find(
				(element): element is HTMLElement =>
					element instanceof HTMLElement && element.dataset['pageId'] !== undefined,
			);
		const page = this.editor.template()?.findPage(sheet?.dataset['pageId'] ?? '');

		if (!sheet || !page) {
			return null;
		}

		return { page, sheet: sheet.getBoundingClientRect() };
	}

	/** A point on screen, in millimetres on the hit page. */
	private pointOn(hit: IPageHit, x: number, y: number): IPoint {
		const size = hit.page.dimensions;

		return {
			x: ((x - hit.sheet.left) / hit.sheet.width) * size.widthMm,
			y: ((y - hit.sheet.top) / hit.sheet.height) * size.heightMm,
		};
	}
}
