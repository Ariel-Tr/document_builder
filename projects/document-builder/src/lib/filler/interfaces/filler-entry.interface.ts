import { DocumentElement, ElementInput, IElementCommon } from 'document-builder/core';

/** One element as a filler page draws it. */
export interface IFillerEntry {
	readonly element: DocumentElement;
	/** The element's common state, with the box where the filler has it now. */
	readonly common: IElementCommon;
	readonly value: ElementInput | null;
	/** Stacking position: above the watermarks below the page content, in element order. */
	readonly layer: number;
	/** Something still stops Complete on this element. */
	readonly missing: boolean;
}
