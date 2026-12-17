import { IInteractionItem } from '../interfaces/interaction-item.interface';
import { IInteractionResult } from '../interfaces/interaction-result.interface';
import { IPointerModifiers } from '../interfaces/pointer-modifiers.interface';
import { IPoint } from '../interfaces/point.interface';
import { PageGeometry } from './page-geometry.model';
import { PointerInteraction } from './pointer-interaction.model';
import { SnapEngine } from './snap-engine.model';

/**
 * Moves one or more items together. The group's outline snaps to guides or the grid
 * and stays on the page.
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
		const bounds = PageGeometry.union(this.items.map((item) => item.rect));
		let dx = point.x - this.origin.x;
		let dy = point.y - this.origin.y;

		const snapped = this.snap.snapRect({ ...bounds, x: bounds.x + dx, y: bounds.y + dy });
		dx += snapped.dx;
		dy += snapped.dy;

		const kept = this.geometry.clamp({ ...bounds, x: bounds.x + dx, y: bounds.y + dy });
		dx = kept.x - bounds.x;
		dy = kept.y - bounds.y;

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
}
