import { IBox } from '../../shared/interfaces/box.interface';

/** State every element has, whatever its type. */
export interface IElementCommon {
	readonly box: IBox;
	/** Degrees clockwise, 0–359. */
	readonly rotation: number;
	/** Foreground colour as hex: text, ink, stroke, border or barcode modules. */
	readonly color: string;
	/** 0 (invisible) to 1 (opaque). */
	readonly opacity: number;
	/** Name in the designer and accessible label in the filler. */
	readonly label: string;
	/** The filler must give this element a value before completing. Only applies to fillable elements. */
	readonly required: boolean;
	/** The filler may move and resize this element inside `movableArea`. */
	readonly fillerMovable: boolean;
	/** Where the filler may move the element. `null` means anywhere on the page. */
	readonly movableArea: IBox | null;
	/** Position in the filler's tab order. `null` follows the page from top-left. */
	readonly tabOrder: number | null;
}
