import { IInteractionItem } from '../../shared/interfaces/interaction-item.interface';
import { IInteractionResult } from '../../shared/interfaces/interaction-result.interface';
import { IPointerModifiers } from '../../shared/interfaces/pointer-modifiers.interface';
import { IPoint } from '../../shared/interfaces/point.interface';
import { PageGeometry } from '../../shared/model/page-geometry.model';
import { PointerInteraction } from '../../shared/model/pointer-interaction.model';

/** Rotates one item around its centre. Shift snaps to `step` degrees. */
export class RotateInteraction extends PointerInteraction {
	constructor(
		origin: IPoint,
		private readonly geometry: PageGeometry,
		private readonly item: IInteractionItem,
		private readonly step: number,
	) {
		super(origin);
	}

	update(point: IPoint, modifiers: IPointerModifiers): IInteractionResult {
		const centre = PageGeometry.center(this.item.rect);
		const start = Math.atan2(this.origin.y - centre.y, this.origin.x - centre.x);
		const now = Math.atan2(point.y - centre.y, point.x - centre.x);
		let degrees = this.item.rotation + ((now - start) * 180) / Math.PI;

		if (modifiers.shift) {
			degrees = Math.round(degrees / this.step) * this.step;
		}

		degrees = Math.round((((degrees % 360) + 360) % 360) * 10) / 10;

		if (degrees >= 360) {
			degrees = 0;
		}

		return {
			changes: [
				{ id: this.item.id, box: this.geometry.toBox(this.item.rect), rotation: degrees },
			],
			guides: [],
		};
	}
}
