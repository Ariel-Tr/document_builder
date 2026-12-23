/**
 * A barcode ready to draw as one SVG path, for views that build their own SVG.
 * Every value is safe to place in markup: numbers, path commands and hex colours.
 */
export interface IBarcodeDrawing {
	/** Width of the symbol with its quiet zone, in modules. */
	readonly width: number;
	/** Height in modules for matrix codes; 1 for linear codes, which stretch to the box. */
	readonly height: number;
	/** `xMidYMid meet` keeps matrix modules square; `none` lets linear codes stretch. */
	readonly preserveAspectRatio: string;
	/** Path data for the dark modules, in module units. */
	readonly path: string;
	readonly color: string;
	/** Background colour, or `null` for transparent. */
	readonly background: string | null;
}
