/** What a designer keyboard shortcut does. Distances are in millimetres. */
export type DesignerShortcut =
	| { readonly kind: 'undo' }
	| { readonly kind: 'redo' }
	| { readonly kind: 'save' }
	| { readonly kind: 'delete' }
	| { readonly kind: 'duplicate' }
	| { readonly kind: 'forward' }
	| { readonly kind: 'backward' }
	| { readonly kind: 'deselect' }
	| { readonly kind: 'nudge'; readonly dx: number; readonly dy: number }
	| { readonly kind: 'resize'; readonly dx: number; readonly dy: number };
