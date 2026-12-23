import { IBarcodeDrawing } from 'document-builder/core';

/** What a barcode view shows: the symbol, nothing yet, or a value the format can't encode. */
export type BarcodeViewState =
	| { readonly kind: 'drawing'; readonly drawing: IBarcodeDrawing; readonly linear: boolean }
	| { readonly kind: 'empty' }
	| { readonly kind: 'invalid' };
