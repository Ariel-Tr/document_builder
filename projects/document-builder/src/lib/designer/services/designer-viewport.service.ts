import { computed, inject, Injectable, signal } from '@angular/core';
import { DESIGNER_DEFAULTS } from '../data/designer-defaults.data';
import { ZoomSetting } from '../types/zoom-setting.type';
import { TemplateEditorService } from './template-editor.service';

/** Zoom, snapping and the other view settings of one designer. */
@Injectable()
export class DesignerViewportService {
	/** Space around the pages inside the canvas, in CSS pixels. */
	static readonly PADDING_PX = 32;

	private readonly editor = inject(TemplateEditorService);

	readonly zoom = signal<ZoomSetting>('fit-width');
	/** Size of the visible canvas area in CSS pixels, measured by the canvas. */
	readonly area = signal({ width: 0, height: 0 });
	readonly snap = signal(false);
	readonly showTabOrder = signal(false);

	/** Grid spacing in mm while snapping is on, otherwise `null`. */
	readonly grid = computed(() => {
		if (this.snap()) {
			return DESIGNER_DEFAULTS.gridMm;
		}

		return null;
	});

	/** Page scale: 1 draws a page at its real size (100%). */
	readonly scale = computed(() => {
		const zoom = this.zoom();

		if (typeof zoom === 'number') {
			return zoom / 100;
		}

		const pages = this.editor.pages();
		const area = this.area();

		if (pages.length === 0 || area.width === 0) {
			return 1;
		}

		const widest = Math.max(...pages.map((page) => page.dimensions.widthMm));
		const tallest = Math.max(...pages.map((page) => page.dimensions.heightMm));
		const pad = DesignerViewportService.PADDING_PX * 2;
		const fitWidth = (area.width - pad) / (widest * DESIGNER_DEFAULTS.pxPerMm);
		let fit = fitWidth;

		if (zoom === 'fit-page') {
			fit = Math.min(fitWidth, (area.height - pad) / (tallest * DESIGNER_DEFAULTS.pxPerMm));
		}

		return Math.min(4, Math.max(0.1, fit));
	});

	readonly percent = computed(() => Math.round(this.scale() * 100));

	zoomIn(): void {
		const next = DESIGNER_DEFAULTS.zoomLevels.find((level) => level > this.percent());

		this.zoom.set(
			next ?? DESIGNER_DEFAULTS.zoomLevels[DESIGNER_DEFAULTS.zoomLevels.length - 1],
		);
	}

	zoomOut(): void {
		const lower = DESIGNER_DEFAULTS.zoomLevels.filter((level) => level < this.percent());

		this.zoom.set(lower[lower.length - 1] ?? DESIGNER_DEFAULTS.zoomLevels[0]);
	}
}
