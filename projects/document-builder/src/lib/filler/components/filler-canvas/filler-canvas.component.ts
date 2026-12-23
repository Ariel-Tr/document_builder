import {
	afterNextRender,
	Component,
	DestroyRef,
	ElementRef,
	inject,
	viewChild,
} from '@angular/core';
import { TranslatePipe } from '../../../i18n/pipes/translate.pipe';
import { IPoint } from '../../../shared/interfaces/point.interface';
import { PinchZoom } from '../../model/pinch-zoom.model';
import { FillerSessionService } from '../../services/filler-session.service';
import { FillerViewportService } from '../../services/filler-viewport.service';
import { FillerPageComponent } from '../filler-page/filler-page.component';

/**
 * The scrolling middle of the filler: every page, one under the other. Two fingers
 * zoom the pages (pinch zoom), between the lowest and the highest zoom level, while
 * the toolbar stays as it is.
 */
@Component({
	selector: 'doc-filler-canvas',
	imports: [FillerPageComponent, TranslatePipe],
	templateUrl: './filler-canvas.component.html',
	styleUrl: './filler-canvas.component.scss',
})
export class FillerCanvasComponent {
	private readonly viewport = inject(FillerViewportService);
	protected readonly session = inject(FillerSessionService);
	protected readonly pages = this.session.pages;

	private readonly scroll = viewChild.required<ElementRef<HTMLElement>>('scroll');
	private pinch: PinchZoom | null = null;

	constructor() {
		const destroyRef = inject(DestroyRef);

		afterNextRender(() => {
			const element = this.scroll().nativeElement;
			const observer = new ResizeObserver(() =>
				this.viewport.area.set({
					width: element.clientWidth,
					height: element.clientHeight,
				}),
			);

			observer.observe(element);
			destroyRef.onDestroy(() => observer.disconnect());
		});
	}

	protected onTouchStart(event: TouchEvent): void {
		if (event.touches.length !== 2) {
			this.pinch = null;

			return;
		}

		const [first, second] = FillerCanvasComponent.points(event);

		this.pinch = new PinchZoom(
			first,
			second,
			this.viewport.percent(),
			this.viewport.minPercent,
			this.viewport.maxPercent,
		);
	}

	protected onTouchMove(event: TouchEvent): void {
		const pinch = this.pinch;

		if (!pinch || event.touches.length !== 2) {
			return;
		}

		event.preventDefault();

		const [first, second] = FillerCanvasComponent.points(event);

		this.viewport.setPercent(pinch.update(first, second));
	}

	protected onTouchEnd(event: TouchEvent): void {
		if (event.touches.length < 2) {
			this.pinch = null;
		}
	}

	private static points(event: TouchEvent): [IPoint, IPoint] {
		const first = event.touches[0];
		const second = event.touches[1];

		return [
			{ x: first.clientX, y: first.clientY },
			{ x: second.clientX, y: second.clientY },
		];
	}
}
