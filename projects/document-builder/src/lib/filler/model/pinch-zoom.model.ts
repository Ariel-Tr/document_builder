import { IPoint } from '../../shared/interfaces/point.interface';

/**
 * A two-finger zoom: the zoom changes by how far the fingers move apart or together,
 * measured from where they touched down, and stays within `min` and `max` percent.
 */
export class PinchZoom {
	private readonly startDistance: number;

	constructor(
		first: IPoint,
		second: IPoint,
		private readonly startPercent: number,
		private readonly min: number,
		private readonly max: number,
	) {
		this.startDistance = PinchZoom.distance(first, second);
	}

	/** The zoom in whole percent for the fingers' new positions. */
	update(first: IPoint, second: IPoint): number {
		let percent = this.startPercent;

		if (this.startDistance > 0) {
			percent = (this.startPercent * PinchZoom.distance(first, second)) / this.startDistance;
		}

		return Math.round(Math.min(this.max, Math.max(this.min, percent)));
	}

	private static distance(first: IPoint, second: IPoint): number {
		return Math.hypot(second.x - first.x, second.y - first.y);
	}
}
