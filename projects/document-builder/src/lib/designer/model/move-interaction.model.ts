import { IInteractionItem } from '../interfaces/interaction-item.interface';
import { IInteractionResult } from '../interfaces/interaction-result.interface';
import { IPointerModifiers } from '../interfaces/pointer-modifiers.interface';
import { IPoint } from '../interfaces/point.interface';
import { PageGeometry } from './page-geometry.model';
import { PointerInteraction } from './pointer-interaction.model';
import { SnapEngine } from './snap-engine.model';

/**
 * Moves one or more items together. The group's outline snaps to guides or the grid.
 * Each item stays inside its bounds (the page, or an element's movable area), and a
 * movable area keeps its element inside it.
 */
export class MoveInteraction extends PointerInteraction {
	constructor(
		origin: IPoint,
		private readonly geometry: PageGeometry,
		private readonly items: readonly IInteractionItem[],
		private readonly snap: SnapEngine,
	) {
		super(origin);
	}

	update(point: IPoint, _modifiers: IPointerModifiers): IInteractionResult {
		const outline = PageGeometry.union(this.items.map((item) => item.rect));
		let dx = point.x - this.origin.x;
		let dy = point.y - this.origin.y;

		const snapped = this.snap.snapRect({ ...outline, x: outline.x + dx, y: outline.y + dy });
		const range = this.range();
		dx = MoveInteraction.limit(dx + snapped.dx, range.minX, range.maxX);
		dy = MoveInteraction.limit(dy + snapped.dy, range.minY, range.maxY);

		return {
			changes: this.items.map((item) => ({
				id: item.id,
				box: this.geometry.toBox({
					...item.rect,
					x: item.rect.x + dx,
					y: item.rect.y + dy,
				}),
			})),
			guides: snapped.guides,
		};
	}

	/**
	 * How far the items can move together: each stays inside its bounds and keeps what it
	 * contains inside it.
	 */
	private range(): { minX: number; maxX: number; minY: number; maxY: number } {
		const range = { minX: -Infinity, maxX: Infinity, minY: -Infinity, maxY: Infinity };

		for (const { rect, bounds = this.geometry.rect, contains } of this.items) {
			range.minX = Math.max(range.minX, bounds.x - rect.x);
			range.maxX = Math.min(range.maxX, bounds.x + bounds.width - rect.x - rect.width);
			range.minY = Math.max(range.minY, bounds.y - rect.y);
			range.maxY = Math.min(range.maxY, bounds.y + bounds.height - rect.y - rect.height);

			if (contains) {
				range.minX = Math.max(
					range.minX,
					contains.x + contains.width - rect.x - rect.width,
				);
				range.maxX = Math.min(range.maxX, contains.x - rect.x);
				range.minY = Math.max(
					range.minY,
					contains.y + contains.height - rect.y - rect.height,
				);
				range.maxY = Math.min(range.maxY, contains.y - rect.y);
			}
		}

		return range;
	}

	/** `value` within `min` and `max`; no movement when the limits contradict each other. */
	private static limit(value: number, min: number, max: number): number {
		if (min > max) {
			return 0;
		}

		return Math.min(Math.max(value, min), max);
	}
}
