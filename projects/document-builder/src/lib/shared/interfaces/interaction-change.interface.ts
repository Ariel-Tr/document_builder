import { IBox } from 'document-builder/core';

/** The new box (in percent of the page) and, for rotation, the new angle of one item. */
export interface IInteractionChange {
	readonly id: string;
	readonly box: IBox;
	readonly rotation?: number;
}
