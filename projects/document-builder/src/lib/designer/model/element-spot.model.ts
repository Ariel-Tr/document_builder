import { IPoint } from '../../shared/interfaces/point.interface';
import { IRect } from '../../shared/interfaces/rect.interface';
import { PageGeometry } from '../../shared/model/page-geometry.model';
import { SnapEngine } from '../../shared/model/snap-engine.model';

/** Where a new element lands on a page. Rects are in millimetres. */
export class ElementSpot {
	/**
	 * Where a clicked palette item goes on a page: at the left margin, `gap` below the
	 * lowest of `others` (at the top margin on an empty page), at its own size but no wider
	 * than the space between the margins. `null` when it doesn't fit above the bottom margin.
	 */
	static stacked(
		size: IRect,
		others: readonly IRect[],
		geometry: PageGeometry,
		margin: number,
		gap: number,
	): IRect | null {
		let top = margin;

		if (others.length > 0) {
			const lowest = Math.max(...others.map((rect) => rect.y + rect.height));
			top = Math.max(margin, lowest + gap);
		}

		const width = Math.min(size.width, geometry.widthMm - margin * 2);

		if (top + size.height > geometry.heightMm - margin) {
			return null;
		}

		return { x: margin, y: top, width, height: size.height };
	}

	/**
	 * `rect` centred on `centre`, snapped to the grid when `grid` is set (as a move snaps),
	 * and kept on the page.
	 */
	static dropped(
		rect: IRect,
		centre: IPoint,
		geometry: PageGeometry,
		grid: number | null,
	): IRect {
		const dropped = {
			...rect,
			x: centre.x - rect.width / 2,
			y: centre.y - rect.height / 2,
		};
		const snap = SnapEngine.forPage(geometry, [], 0, grid).snapRect(dropped);

		return geometry.clamp({ ...dropped, x: dropped.x + snap.dx, y: dropped.y + snap.dy });
	}
}
