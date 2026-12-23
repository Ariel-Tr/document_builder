import { IRect } from './rect.interface';

/** Something a pointer interaction changes: an element, or an element's movable area. */
export interface IInteractionItem {
	readonly id: string;
	readonly rect: IRect;
	/** Degrees clockwise. */
	readonly rotation: number;
	/** Where the item has to stay: an element's movable area. Defaults to the page. */
	readonly bounds?: IRect;
	/** What the item has to keep inside it: a movable area keeps its element. */
	readonly contains?: IRect | null;
}
