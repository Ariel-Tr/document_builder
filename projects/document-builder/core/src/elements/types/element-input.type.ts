/**
 * A value the filler gave an element. `kind` matches the element's `inputKind()`.
 * Dates are `YYYY-MM-DD`; images and signatures are asset IDs from the host's `IAssetStore`.
 */
export type ElementInput =
	| { readonly kind: 'text'; readonly value: string }
	| { readonly kind: 'date'; readonly value: string }
	| { readonly kind: 'image'; readonly assetId: string }
	| { readonly kind: 'signature'; readonly assetId: string; readonly signedAt: string };
