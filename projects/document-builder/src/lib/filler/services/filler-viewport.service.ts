import { DOCUMENT } from '@angular/common';
import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { IViewArea } from '../../shared/interfaces/view-area.interface';
import { PageZoom } from '../../shared/model/page-zoom.model';
import { ZoomSetting } from '../../shared/types/zoom-setting.type';
import { FILLER_DEFAULTS } from '../data/filler-defaults.data';
import { FillerSessionService } from './filler-session.service';

/**
 * Zoom and screen size for one filler. Below `FILLER_DEFAULTS.compactBelowPx` wide the
 * filler is `compact`: inputs open in a bottom sheet and the signing pad fills the screen.
 */
@Injectable()
export class FillerViewportService {
	private readonly session = inject(FillerSessionService);
	private readonly view = inject(DOCUMENT).defaultView;
	private readonly levels = FILLER_DEFAULTS.zoomLevels;

	readonly zoom = signal<ZoomSetting>('fit-width');
	/** Size of the visible page area in CSS pixels, measured by the canvas. */
	readonly area = signal<IViewArea>({ width: 0, height: 0 });
	readonly compact = signal(false);
	readonly minPercent = this.levels[0];
	readonly maxPercent = this.levels[this.levels.length - 1];

	/** Page scale: 1 draws a page at its real size (100%). */
	readonly scale = computed(() =>
		PageZoom.scale(
			this.zoom(),
			this.session.pages().map((page) => page.dimensions),
			this.area(),
			FILLER_DEFAULTS.paddingPx,
		),
	);

	readonly percent = computed(() => Math.round(this.scale() * 100));

	constructor() {
		this.watchWidth();
	}

	zoomIn(): void {
		this.zoom.set(PageZoom.zoomIn(this.percent(), this.levels));
	}

	zoomOut(): void {
		this.zoom.set(PageZoom.zoomOut(this.percent(), this.levels));
	}

	/** A zoom between the lowest and the highest level, as pinch zoom sets it. */
	setPercent(percent: number): void {
		this.zoom.set(Math.round(Math.min(this.maxPercent, Math.max(this.minPercent, percent))));
	}

	private watchWidth(): void {
		if (typeof this.view?.matchMedia !== 'function') {
			return;
		}

		const query = this.view.matchMedia(`(width < ${FILLER_DEFAULTS.compactBelowPx}px)`);
		const update = (): void => this.compact.set(query.matches);

		update();
		query.addEventListener('change', update);
		inject(DestroyRef).onDestroy(() => query.removeEventListener('change', update));
	}
}
