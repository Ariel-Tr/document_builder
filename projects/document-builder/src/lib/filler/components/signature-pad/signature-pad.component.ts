import {
	afterNextRender,
	Component,
	computed,
	DestroyRef,
	effect,
	ElementRef,
	inject,
	input,
	output,
	viewChild,
} from '@angular/core';
import { IPoint } from '../../../shared/interfaces/point.interface';
import { SignatureDrawing } from '../../model/signature-drawing.model';
import { SignatureImage } from '../../model/signature-image.model';

/**
 * The signing pad: a canvas in the signature element's proportions that draws with the
 * pointer, in the element's ink colour and thickness. The drawing belongs to the parent,
 * which clears or undoes it and ticks `revision` so the pad redraws.
 */
@Component({
	selector: 'doc-signature-pad',
	templateUrl: './signature-pad.component.html',
	styleUrl: './signature-pad.component.scss',
	host: { '[style.--pad-ratio]': 'ratio()' },
})
export class SignaturePadComponent {
	readonly drawing = input.required<SignatureDrawing>();
	readonly widthMm = input.required<number>();
	readonly heightMm = input.required<number>();
	readonly color = input.required<string>();
	/** Pen thickness in points, as on the page. */
	readonly inkWidth = input.required<number>();
	readonly label = input.required<string>();
	/** Ticked by the parent after it changes the drawing. */
	readonly revision = input(0);

	/** A stroke was finished. */
	readonly drawn = output<void>();

	protected readonly ratio = computed(() => this.widthMm() / Math.max(1, this.heightMm()));

	private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
	private pointerId: number | null = null;

	constructor() {
		const destroyRef = inject(DestroyRef);

		effect(() => {
			this.revision();
			this.drawing();
			this.redraw();
		});

		afterNextRender(() => {
			const canvas = this.canvas().nativeElement;
			const observer = new ResizeObserver(() => this.redraw());

			observer.observe(canvas);
			destroyRef.onDestroy(() => observer.disconnect());
		});
	}

	protected onPointerDown(event: PointerEvent): void {
		if (event.button !== 0 || this.pointerId !== null) {
			return;
		}

		event.preventDefault();
		this.pointerId = event.pointerId;
		this.canvas().nativeElement.setPointerCapture(event.pointerId);
		this.drawing().begin(this.toPoint(event));
		this.redraw();
	}

	protected onPointerMove(event: PointerEvent): void {
		if (event.pointerId !== this.pointerId) {
			return;
		}

		// Pens and fast fingers send several points per frame.
		const events = event.getCoalescedEvents?.() ?? [event];

		for (const item of events) {
			this.drawing().extend(this.toPoint(item));
		}

		this.redraw();
	}

	protected onPointerUp(event: PointerEvent): void {
		if (event.pointerId !== this.pointerId) {
			return;
		}

		this.pointerId = null;
		this.drawing().end();
		this.redraw();
		this.drawn.emit();
	}

	/** Sizes the canvas to its box at the screen's pixel density and draws the strokes. */
	private redraw(): void {
		const canvas = this.canvas().nativeElement;
		const context = canvas.getContext?.('2d');
		const width = canvas.clientWidth;
		const height = canvas.clientHeight;

		if (!context || width === 0 || height === 0) {
			return;
		}

		const density = globalThis.devicePixelRatio || 1;
		const pixelWidth = Math.round(width * density);
		const pixelHeight = Math.round(height * density);

		if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
			canvas.width = pixelWidth;
			canvas.height = pixelHeight;
		}

		const pxPerMm = pixelWidth / this.widthMm();

		this.drawing().draw(context, pixelWidth, pixelHeight, {
			color: this.color(),
			width: SignatureImage.inkWidth(this.inkWidth(), pxPerMm),
		});
	}

	/** The pointer's position as a fraction of the pad. */
	private toPoint(event: PointerEvent): IPoint {
		const rect = this.canvas().nativeElement.getBoundingClientRect();

		return {
			x: (event.clientX - rect.left) / Math.max(1, rect.width),
			y: (event.clientY - rect.top) / Math.max(1, rect.height),
		};
	}
}
