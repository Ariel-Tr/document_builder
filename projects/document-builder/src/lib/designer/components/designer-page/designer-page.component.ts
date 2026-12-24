import { NgComponentOutlet } from '@angular/common';
import {
	Component,
	computed,
	ElementRef,
	inject,
	input,
	signal,
	viewChild,
	viewChildren,
} from '@angular/core';
import {
	Box,
	DocumentElement,
	DocumentPage,
	TabOrder,
	WatermarkElement,
} from 'document-builder/core';
import { AssetUrlService } from '../../../assets/services/asset-url.service';
import { ElementCatalogService } from '../../../elements/services/element-catalog.service';
import { TranslatePipe } from '../../../i18n/pipes/translate.pipe';
import { DESIGNER_DEFAULTS } from '../../data/designer-defaults.data';
import { RESIZE_HANDLES } from '../../../shared/data/resize-handles.data';
import { IGestureStart } from '../../interfaces/gesture-start.interface';
import { IGuide } from '../../../shared/interfaces/guide.interface';
import { IInteractionItem } from '../../../shared/interfaces/interaction-item.interface';
import { IPoint } from '../../../shared/interfaces/point.interface';
import { MoveInteraction } from '../../../shared/model/move-interaction.model';
import { PageGeometry } from '../../../shared/model/page-geometry.model';
import { PointerInteraction } from '../../../shared/model/pointer-interaction.model';
import { ResizeInteraction } from '../../../shared/model/resize-interaction.model';
import { RotateInteraction } from '../../model/rotate-interaction.model';
import { SnapEngine } from '../../../shared/model/snap-engine.model';
import { DesignerActionsService } from '../../services/designer-actions.service';
import { DesignerSchemaService } from '../../services/designer-schema.service';
import { DesignerSelectionService } from '../../services/designer-selection.service';
import { DesignerViewportService } from '../../services/designer-viewport.service';
import { TemplateEditorService } from '../../services/template-editor.service';
import { ResizeHandle } from '../../../shared/types/resize-handle.type';
import { DesignerElementComponent } from '../designer-element/designer-element.component';

/** A gesture between pointer-down and pointer-up. */
interface IActiveGesture {
	readonly start: IGestureStart;
	readonly origin: IPoint;
	readonly id: string;
	interaction: PointerInteraction | null;
}

/**
 * One page in the designer, drawn at its real size in millimetres and scaled to the
 * zoom. It runs the pointer gestures on its elements and shows the grid, alignment
 * guides, the selected element's movable area and the tab order.
 */
@Component({
	selector: 'doc-designer-page',
	imports: [NgComponentOutlet, DesignerElementComponent, TranslatePipe],
	templateUrl: './designer-page.component.html',
	styleUrl: './designer-page.component.scss',
})
export class DesignerPageComponent {
	private static gestureCount = 0;

	private readonly editor = inject(TemplateEditorService);
	private readonly selection = inject(DesignerSelectionService);
	private readonly viewport = inject(DesignerViewportService);
	private readonly actions = inject(DesignerActionsService);
	private readonly catalog = inject(ElementCatalogService);
	private readonly assets = inject(AssetUrlService);
	private readonly schema = inject(DesignerSchemaService);

	readonly page = input.required<DocumentPage>();

	protected readonly context = this.schema.context;
	protected readonly scale = this.viewport.scale;
	protected readonly grid = this.viewport.grid;
	protected readonly showTabOrder = this.viewport.showTabOrder;
	protected readonly areaHandles: readonly ResizeHandle[] = RESIZE_HANDLES;
	protected readonly guides = signal<readonly IGuide[]>([]);

	private readonly sheet = viewChild.required<ElementRef<HTMLElement>>('sheet');
	private readonly frames = viewChildren(DesignerElementComponent);
	private gesture: IActiveGesture | null = null;

	protected readonly size = computed(() => {
		this.editor.revision();

		return this.page().dimensions;
	});

	protected readonly geometry = computed(() => {
		const size = this.size();

		return new PageGeometry(size.widthMm, size.heightMm);
	});

	protected readonly elements = computed(() => {
		this.editor.revision();

		return [...this.page().elements];
	});

	protected readonly watermarks = computed(() => {
		const id = this.page().id;

		return this.editor.watermarks().filter((watermark) => watermark.appliesTo(id));
	});

	protected readonly below = computed(() =>
		this.watermarks().filter((watermark) => watermark.props.layer === 'below'),
	);

	protected readonly above = computed(() =>
		this.watermarks().filter((watermark) => watermark.props.layer === 'above'),
	);

	protected readonly background = computed(() => {
		this.editor.revision();
		const assetId = this.page().backgroundAssetId;

		if (assetId === null) {
			return null;
		}

		return this.assets.url(assetId);
	});

	/** The element Tab enters this page on: the selected one, or the first in reading order. */
	protected readonly tabStop = computed(() => {
		const elements = this.elements();
		const selected = elements.find((element) => this.selection.has(element.id));

		return selected?.id ?? TabOrder.readingOrder(elements)[0]?.id ?? null;
	});

	protected readonly tabSequence = computed(() =>
		TabOrder.sequence(this.elements()).map((element, index) => ({
			element,
			number: index + 1,
		})),
	);

	/** The selected element's movable area, when it is on this page and the filler may move it. */
	protected readonly movableArea = computed(() => {
		this.editor.revision();
		const element = this.selection.single();

		if (
			!element ||
			!element.common.fillerMovable ||
			this.editor.pageOf(element.id) !== this.page().id
		) {
			return null;
		}

		return { element, box: element.common.movableArea ?? Box.PAGE };
	});

	protected viewOf(element: DocumentElement): ReturnType<ElementCatalogService['view']> {
		return this.catalog.view(element.type);
	}

	protected isSelected(id: string): boolean {
		return this.selection.has(id);
	}

	protected hasHandles(id: string): boolean {
		return this.selection.single()?.id === id;
	}

	protected onSheetPointerDown(event: PointerEvent): void {
		if (event.button !== 0) {
			return;
		}

		this.selection.activatePage(this.page().id);

		if (!event.shiftKey) {
			this.selection.clear();
		}
	}

	protected onAreaPointerDown(
		event: PointerEvent,
		elementId: string,
		handle: ResizeHandle | null,
	): void {
		if (event.button !== 0) {
			return;
		}

		event.stopPropagation();
		let kind: 'move' | 'resize' = 'move';

		if (handle) {
			kind = 'resize';
		}

		this.startGesture({ event, elementId, kind, handle, area: true });
	}

	protected startGesture(start: IGestureStart): void {
		const id = start.elementId;

		if (!start.area && start.kind === 'move') {
			if (start.event.shiftKey) {
				this.selection.toggle(id);
			} else if (!this.selection.has(id)) {
				this.selection.select(id);
			}
		}

		this.selection.activatePage(this.page().id);

		if (!this.selection.has(id) && !start.area) {
			return;
		}

		// Preventing the default stops text selection, and with it the browser's focus
		// move, so focus the element here: keyboard shortcuts then act on it.
		start.event.preventDefault();
		this.frames()
			.find((frame) => frame.element().id === id)
			?.focus({ preventScroll: true });
		this.gesture = {
			start,
			origin: this.toPoint(start.event),
			id: `pointer:${DesignerPageComponent.gestureCount++}`,
			interaction: null,
		};
	}

	protected onPointerMove(event: PointerEvent): void {
		const gesture = this.gesture;

		if (!gesture) {
			return;
		}

		// The button was released where the page didn't hear it.
		if ((event.buttons & 1) === 0) {
			this.onPointerUp();

			return;
		}

		if (!gesture.interaction) {
			const dx = event.clientX - gesture.start.event.clientX;
			const dy = event.clientY - gesture.start.event.clientY;

			if (Math.hypot(dx, dy) < DESIGNER_DEFAULTS.dragThresholdPx) {
				return;
			}

			// Capture only once it's a drag, so a click or double-click still reaches the
			// element (double-click edits text).
			this.sheet().nativeElement.setPointerCapture(event.pointerId);
			gesture.interaction = this.createInteraction(gesture);
		}

		if (!gesture.interaction) {
			return;
		}

		const result = gesture.interaction.update(this.toPoint(event), { shift: event.shiftKey });

		this.actions.applyInteraction(result, gesture.id, gesture.start.area);
		this.guides.set(result.guides);
	}

	protected onPointerUp(): void {
		const gesture = this.gesture;

		if (!gesture) {
			return;
		}

		// A click without a drag on one of several selected elements selects just that one.
		const start = gesture.start;
		const plainClick = !gesture.interaction && start.kind === 'move' && !start.area;

		if (plainClick && !start.event.shiftKey && this.selection.ids().length > 1) {
			this.selection.select(start.elementId);
		}

		this.gesture = null;
		this.guides.set([]);
		this.actions.seal();
	}

	/**
	 * Moves focus to the next element in reading order. At the first or last element the
	 * browser moves on: the other elements are out of the tab order, so Tab leaves the page.
	 */
	protected onTabbed(element: DocumentElement, event: KeyboardEvent): void {
		const order = TabOrder.readingOrder(this.elements());
		let index = order.findIndex((item) => item.id === element.id) + 1;

		if (event.shiftKey) {
			index -= 2;
		}

		const next = order[index];

		if (!next) {
			return;
		}

		event.preventDefault();
		this.selection.select(next.id);
		this.frames()
			.find((frame) => frame.element().id === next.id)
			?.focus();
	}

	protected onFocused(element: DocumentElement): void {
		if (!this.selection.has(element.id)) {
			this.selection.select(element.id);
		}
	}

	private createInteraction(gesture: IActiveGesture): PointerInteraction | null {
		const { start, origin } = gesture;
		const geometry = this.geometry();
		const target = this.editor.findElement(start.elementId);

		if (!target) {
			return null;
		}

		const item = this.interactionItem(target, start.area);
		const moving = this.movingItems(target, start.area, item);
		const movingIds = new Set(moving.map((entry) => entry.id));
		const others = this.elements()
			.filter((element) => !movingIds.has(element.id))
			.map((element) => geometry.toRect(element.box));
		const thresholdMm =
			DESIGNER_DEFAULTS.guideThresholdPx / (this.scale() * DESIGNER_DEFAULTS.pxPerMm);
		const snap = SnapEngine.forPage(geometry, others, thresholdMm, this.grid());

		switch (start.kind) {
			case 'resize':
				return new ResizeInteraction(
					origin,
					geometry,
					item,
					start.handle ?? 'se',
					snap,
					DESIGNER_DEFAULTS.minSizeMm,
				);
			case 'rotate':
				return new RotateInteraction(
					origin,
					geometry,
					item,
					DESIGNER_DEFAULTS.rotationStep,
				);
			default:
				return new MoveInteraction(origin, geometry, moving, snap);
		}
	}

	/** The selected items on this page that move together with `target`. */
	private movingItems(
		target: DocumentElement,
		area: boolean,
		item: IInteractionItem,
	): IInteractionItem[] {
		if (area || target instanceof WatermarkElement) {
			return [item];
		}

		return this.elements()
			.filter((element) => this.selection.has(element.id))
			.map((element) => this.interactionItem(element, false));
	}

	/**
	 * What a gesture changes. An element stays inside its movable area while the filler
	 * may move it; a movable area stays on the page and keeps its element inside it.
	 */
	private interactionItem(element: DocumentElement, area: boolean): IInteractionItem {
		const geometry = this.geometry();
		const rect = geometry.toRect(element.box);

		if (area) {
			return {
				id: element.id,
				rect: geometry.toRect(element.common.movableArea ?? Box.PAGE),
				rotation: 0,
				bounds: geometry.rect,
				contains: rect,
			};
		}

		return {
			id: element.id,
			rect,
			rotation: element.common.rotation,
			bounds: geometry.boundsOf(element.common),
		};
	}

	/** The pointer's position on the page in millimetres. */
	private toPoint(event: PointerEvent): IPoint {
		const rect = this.sheet().nativeElement.getBoundingClientRect();
		const size = this.size();

		return {
			x: ((event.clientX - rect.left) / rect.width) * size.widthMm,
			y: ((event.clientY - rect.top) / rect.height) * size.heightMm,
		};
	}
}
