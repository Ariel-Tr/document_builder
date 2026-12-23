import { IPageSize } from '../interfaces/page-size.interface';
import { IViewArea } from '../interfaces/view-area.interface';
import { ZoomSetting } from '../types/zoom-setting.type';

/**
 * Page scale for a zoom setting, shared by the designer and the filler. A scale of 1
 * draws a page at its real size (100%).
 */
export class PageZoom {
	/** CSS pixels per millimetre at 100%. */
	static readonly PX_PER_MM = 96 / 25.4;
	/** Fitting never goes below or above these scales. */
	static readonly MIN_FIT = 0.1;
	static readonly MAX_FIT = 4;

	/**
	 * A percentage as a scale, or the scale that fits the widest page's width (and for
	 * `fit-page` also the tallest page's height) inside `area`, less `paddingPx` on each
	 * side. Before the area is measured, fitting gives 1.
	 */
	static scale(
		zoom: ZoomSetting,
		pages: readonly IPageSize[],
		area: IViewArea,
		paddingPx: number,
	): number {
		if (typeof zoom === 'number') {
			return zoom / 100;
		}

		if (pages.length === 0 || area.width === 0) {
			return 1;
		}

		const widest = Math.max(...pages.map((page) => page.widthMm));
		const tallest = Math.max(...pages.map((page) => page.heightMm));
		const pad = paddingPx * 2;
		let fit = (area.width - pad) / (widest * PageZoom.PX_PER_MM);

		if (zoom === 'fit-page') {
			fit = Math.min(fit, (area.height - pad) / (tallest * PageZoom.PX_PER_MM));
		}

		return Math.min(PageZoom.MAX_FIT, Math.max(PageZoom.MIN_FIT, fit));
	}

	/** The next level above `percent`, or the highest level. */
	static zoomIn(percent: number, levels: readonly number[]): number {
		return levels.find((level) => level > percent) ?? levels[levels.length - 1];
	}

	/** The next level below `percent`, or the lowest level. */
	static zoomOut(percent: number, levels: readonly number[]): number {
		const lower = levels.filter((level) => level < percent);

		return lower[lower.length - 1] ?? levels[0];
	}
}
