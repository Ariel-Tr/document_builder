import { PaletteItem } from '../types/palette-item.type';

/** A palette item being dragged towards a page. Coordinates are client pixels. */
export interface IPaletteDrag {
	readonly item: PaletteItem;
	/** Text shown on the drag preview. */
	readonly label: string;
	readonly x: number;
	readonly y: number;
}
