import { IGuide } from './guide.interface';

/** How far to shift a moving rectangle so it snaps, and the guides it snapped to. */
export interface ISnapResult {
	readonly dx: number;
	readonly dy: number;
	readonly guides: readonly IGuide[];
}
