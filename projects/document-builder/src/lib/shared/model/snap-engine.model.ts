import { IGuide } from '../interfaces/guide.interface';
import { IRect } from '../interfaces/rect.interface';
import { ISnapResult } from '../interfaces/snap-result.interface';
import { PageGeometry } from './page-geometry.model';

/**
 * Snaps moving edges to alignment targets (the page's edges and centre, and other
 * elements' edges and centres). Where no target is close enough and the grid is on,
 * it snaps to the grid instead. All lengths are in millimetres.
 */
export class SnapEngine {
	constructor(
		private readonly targetsX: readonly number[],
		private readonly targetsY: readonly number[],
		/** How close an edge has to be to a target to snap to it. */
		private readonly threshold: number,
		/** Grid spacing, or `null` when snapping to the grid is off. */
		private readonly grid: number | null,
	) {}

	/** Targets from the page and from the elements that aren't moving. */
	static forPage(
		geometry: PageGeometry,
		others: readonly IRect[],
		threshold: number,
		grid: number | null,
	): SnapEngine {
		const xs = [0, geometry.widthMm / 2, geometry.widthMm];
		const ys = [0, geometry.heightMm / 2, geometry.heightMm];

		for (const rect of others) {
			xs.push(rect.x, rect.x + rect.width / 2, rect.x + rect.width);
			ys.push(rect.y, rect.y + rect.height / 2, rect.y + rect.height);
		}

		return new SnapEngine(xs, ys, threshold, grid);
	}

	/** Snaps the left, centre or right (and top, middle or bottom) of a moving rect. */
	snapRect(rect: IRect): ISnapResult {
		const x = this.snapAxis(
			[rect.x, rect.x + rect.width / 2, rect.x + rect.width],
			this.targetsX,
			rect.x,
		);
		const y = this.snapAxis(
			[rect.y, rect.y + rect.height / 2, rect.y + rect.height],
			this.targetsY,
			rect.y,
		);
		const guides: IGuide[] = [];

		if (x.guide !== null) {
			guides.push({ axis: 'x', position: x.guide });
		}

		if (y.guide !== null) {
			guides.push({ axis: 'y', position: y.guide });
		}

		return { dx: x.offset, dy: y.offset, guides };
	}

	/** Snaps one moving edge, for resizing. */
	snapEdge(axis: 'x' | 'y', value: number): { value: number; guide: IGuide | null } {
		let targets = this.targetsY;

		if (axis === 'x') {
			targets = this.targetsX;
		}

		const snapped = this.snapAxis([value], targets, value);
		let guide: IGuide | null = null;

		if (snapped.guide !== null) {
			guide = { axis, position: snapped.guide };
		}

		return { value: value + snapped.offset, guide };
	}

	/** The smallest offset that puts one candidate on a target, else on the grid. */
	private snapAxis(
		candidates: readonly number[],
		targets: readonly number[],
		gridAnchor: number,
	): { offset: number; guide: number | null } {
		let best: { offset: number; guide: number | null } | null = null;

		for (const candidate of candidates) {
			for (const target of targets) {
				const offset = target - candidate;
				const closer = best === null || Math.abs(offset) < Math.abs(best.offset);

				if (Math.abs(offset) <= this.threshold && closer) {
					best = { offset, guide: target };
				}
			}
		}

		if (best) {
			return best;
		}

		if (this.grid !== null) {
			return {
				offset: Math.round(gridAnchor / this.grid) * this.grid - gridAnchor,
				guide: null,
			};
		}

		return { offset: 0, guide: null };
	}
}
