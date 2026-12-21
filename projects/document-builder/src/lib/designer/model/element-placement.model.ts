import { IPoint } from '../interfaces/point.interface';
import { IRect } from '../interfaces/rect.interface';
import { PageGeometry } from './page-geometry.model';
import { SnapEngine } from './snap-engine.model';

/** Where a new element lands on a page. Rects are in millimetres. */
export class ElementPlacement {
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
