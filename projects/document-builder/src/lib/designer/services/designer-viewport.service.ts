import { computed, inject, Injectable, signal } from '@angular/core';
import { PageZoom } from '../../shared/model/page-zoom.model';
import { ZoomSetting } from '../../shared/types/zoom-setting.type';
import { DESIGNER_DEFAULTS } from '../data/designer-defaults.data';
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
	readonly scale = computed(() =>
		PageZoom.scale(
			this.zoom(),
			this.editor.pages().map((page) => page.dimensions),
			this.area(),
			DesignerViewportService.PADDING_PX,
		),
	);

	readonly percent = computed(() => Math.round(this.scale() * 100));

	zoomIn(): void {
		this.zoom.set(PageZoom.zoomIn(this.percent(), DESIGNER_DEFAULTS.zoomLevels));
	}

	zoomOut(): void {
		this.zoom.set(PageZoom.zoomOut(this.percent(), DESIGNER_DEFAULTS.zoomLevels));
	}
}
