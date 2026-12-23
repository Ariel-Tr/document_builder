import { NgComponentOutlet } from '@angular/common';
import { Component, computed, ElementRef, inject, input, signal, viewChild } from '@angular/core';
import { DocumentElement, DocumentPage, TabOrder } from 'document-builder/core';
import { AssetUrlService } from '../../../assets/services/asset-url.service';
import { ElementCatalogService } from '../../../elements/services/element-catalog.service';
import { IGuide } from '../../../shared/interfaces/guide.interface';
import { IInteractionItem } from '../../../shared/interfaces/interaction-item.interface';
import { IPoint } from '../../../shared/interfaces/point.interface';
import { MoveInteraction } from '../../../shared/model/move-interaction.model';
import { PageGeometry } from '../../../shared/model/page-geometry.model';
import { PageZoom } from '../../../shared/model/page-zoom.model';
import { PointerInteraction } from '../../../shared/model/pointer-interaction.model';
import { ResizeInteraction } from '../../../shared/model/resize-interaction.model';
import { SnapEngine } from '../../../shared/model/snap-engine.model';
import { FILLER_DEFAULTS } from '../../data/filler-defaults.data';
import { IActiveFillerGesture } from '../../interfaces/active-filler-gesture.interface';
import { IFillerEntry } from '../../interfaces/filler-entry.interface';
import { IFillerGesture } from '../../interfaces/filler-gesture.interface';
import { INudge } from '../../interfaces/nudge.interface';
import { FillerSessionService } from '../../services/filler-session.service';
import { FillerViewportService } from '../../services/filler-viewport.service';
import { FillerElementComponent } from '../filler-element/filler-element.component';

/**
 * One page in the filler, drawn at its real size in millimetres and scaled to the zoom.
 * Elements are in the page's tab order, so Tab moves through the inputs in the order
 * the designer set; `z-index` keeps them stacked as designed. The page runs the move
 * and resize gestures of filler-movable elements.
 */
@Component({
	selector: 'doc-filler-page',
	imports: [NgComponentOutlet, FillerElementComponent],
	templateUrl: './filler-page.component.html',
	styleUrl: './filler-page.component.scss',
})
export class FillerPageComponent {
	private readonly session = inject(FillerSessionService);
	private readonly viewport = inject(FillerViewportService);
	private readonly catalog = inject(ElementCatalogService);
	private readonly assets = inject(AssetUrlService);

	readonly page = input.required<DocumentPage>();

	protected readonly context = this.session.context;
	protected readonly scale = this.viewport.scale;
	protected readonly editable = computed(() => !this.session.isCompleted());
	protected readonly guides = signal<readonly IGuide[]>([]);

	private readonly sheet = viewChild.required<ElementRef<HTMLElement>>('sheet');
	private gesture: IActiveFillerGesture | null = null;

	protected readonly size = computed(() => this.page().dimensions);

	protected readonly geometry = computed(() => {
		const size = this.size();

		return new PageGeometry(size.widthMm, size.heightMm);
	});

	protected readonly watermarks = computed(() => {
		const id = this.page().id;

		return this.session.watermarks().filter((watermark) => watermark.appliesTo(id));
	});

	protected readonly below = computed(() =>
		this.watermarks().filter((watermark) => watermark.props.layer === 'below'),
	);

	protected readonly above = computed(() =>
		this.watermarks().filter((watermark) => watermark.props.layer === 'above'),
	);

	protected readonly background = computed(() => {
		const assetId = this.page().backgroundAssetId;

		if (assetId === null) {
			return null;
		}

		return this.assets.url(assetId);
	});

	/** Above every element, so watermarks set to "above" cover the page content. */
	protected readonly topLayer = computed(() => this.page().elements.length + 1);

	/** The page's elements in tab order: the fillable ones first, then the rest. */
	protected readonly entries = computed<readonly IFillerEntry[]>(() => {
		this.session.revision();
		const elements = this.page().elements;
		const missing = new Set(this.session.problems().map((problem) => problem.elementId));
		const fillable = TabOrder.sequence(elements);
		const rest = TabOrder.readingOrder(elements.filter((element) => !element.isFillable()));

		return [...fillable, ...rest].map((element) => ({
			element,
			common: { ...element.common, box: this.session.boxFor(element) },
			value: this.session.input(element.id),
			layer: elements.indexOf(element) + 1,
			missing: missing.has(element.id),
		}));
	});

	protected viewOf(element: DocumentElement): ReturnType<ElementCatalogService['view']> {
		return this.catalog.view(element.type);
	}

	protected startGesture(start: IFillerGesture): void {
		const element = this.page().elements.find((item) => item.id === start.elementId);

		if (!element || !this.editable()) {
			return;
		}

		// Stops text selection and the browser's own drag while the element moves.
		start.event.preventDefault();
		this.gesture = { start, element, origin: this.toPoint(start.event), interaction: null };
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

			if (Math.hypot(dx, dy) < FILLER_DEFAULTS.dragThresholdPx) {
				return;
			}

			this.sheet().nativeElement.setPointerCapture(event.pointerId);
			gesture.interaction = this.createInteraction(gesture);
		}

		const result = gesture.interaction.update(this.toPoint(event), { shift: event.shiftKey });

		for (const change of result.changes) {
			this.session.moveElement(gesture.element, change.box);
		}

		this.guides.set(result.guides);
	}

	protected onPointerUp(): void {
		this.gesture = null;
		this.guides.set([]);
	}

	/** Moves the element by the step, or resizes it with Alt; it stays in its movable area. */
	protected nudge(element: DocumentElement, nudge: INudge): void {
		if (!this.editable() || !element.common.fillerMovable) {
			return;
		}

		const geometry = this.geometry();
		const rect = geometry.toRect(this.session.boxFor(element));
		const min = FILLER_DEFAULTS.minSizeMm;
		let next = { ...rect, x: rect.x + nudge.dxMm, y: rect.y + nudge.dyMm };

		if (nudge.resize) {
			next = {
				...rect,
				width: Math.max(min, rect.width + nudge.dxMm),
				height: Math.max(min, rect.height + nudge.dyMm),
			};
		}

		this.session.moveElement(element, geometry.toBox(next).toJSON());
	}

	private createInteraction(gesture: IActiveFillerGesture): PointerInteraction {
		const { start, element, origin } = gesture;
		const geometry = this.geometry();
		const item: IInteractionItem = {
			id: element.id,
			rect: geometry.toRect(this.session.boxFor(element)),
			rotation: element.common.rotation,
			bounds: geometry.boundsOf(element.common),
		};
		const others = this.entries()
			.filter((entry) => entry.element.id !== element.id)
			.map((entry) => geometry.toRect(entry.common.box));
		const thresholdMm = FILLER_DEFAULTS.guideThresholdPx / (this.scale() * PageZoom.PX_PER_MM);
		const snap = SnapEngine.forPage(geometry, others, thresholdMm, null);

		if (start.kind === 'resize') {
			return new ResizeInteraction(
				origin,
				geometry,
				item,
				start.handle ?? 'se',
				snap,
				FILLER_DEFAULTS.minSizeMm,
			);
		}

		return new MoveInteraction(origin, geometry, [item], snap);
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
