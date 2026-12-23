import { IFieldDefinition } from 'document-builder/core';

/** Something the user can add from the left panel: an element type or a data field. */
export type PaletteItem =
	| { readonly kind: 'element'; readonly type: string }
	| { readonly kind: 'field'; readonly field: IFieldDefinition };
