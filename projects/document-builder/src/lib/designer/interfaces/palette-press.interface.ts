import { DocumentElement } from 'document-builder/core';
import { PaletteItem } from '../types/palette-item.type';

/** A pointer pressed on a palette item. It becomes a drag once it moves far enough. */
export interface IPalettePress {
	readonly item: PaletteItem;
	readonly pointerId: number;
	readonly x: number;
	readonly y: number;
	/** Created when the press becomes a drag. */
	element: DocumentElement | null;
}
