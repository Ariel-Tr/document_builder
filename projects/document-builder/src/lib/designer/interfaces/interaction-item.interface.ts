import { IRect } from './rect.interface';

/** Something a pointer interaction changes: an element, or an element's movable area. */
export interface IInteractionItem {
	readonly id: string;
	readonly rect: IRect;
	/** Degrees clockwise. */
	readonly rotation: number;
}
