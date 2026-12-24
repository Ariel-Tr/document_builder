import { Type } from '@angular/core';
import { DocumentElement } from 'document-builder/core';
import { IElementViewInputs } from './element-view-inputs.interface';

/** One element as a print page draws it. */
export interface IPrintEntry {
	readonly element: DocumentElement;
	/** The component that draws the element's type. */
	readonly view: Type<object>;
	/** The view's inputs, with the box where the filler left the element. */
	readonly inputs: IElementViewInputs;
	/** Stacking position: above the watermarks below the page content, in element order. */
	readonly layer: number;
}
