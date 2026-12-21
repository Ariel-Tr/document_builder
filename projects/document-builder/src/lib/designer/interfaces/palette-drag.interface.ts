import { DocumentElement } from 'document-builder/core';

/**
 * A palette item being dragged: a preview of the element it adds, placed where it would
 * land. Positions are client pixels; the size is in millimetres, drawn at `scale`.
 */
export interface IPaletteDrag {
	/** The element the drop adds. It isn't on the template. */
	readonly element: DocumentElement;
	readonly x: number;
	readonly y: number;
	readonly widthMm: number;
	readonly heightMm: number;
	/** Screen size of one millimetre, relative to 100% zoom. */
	readonly scale: number;
	/** Whether releasing now adds the element: the pointer is over a page. */
	readonly overPage: boolean;
}
