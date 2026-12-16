/** Where an image element's picture comes from right now. */
export type ImageSource =
	| { readonly kind: 'asset'; readonly assetId: string }
	| { readonly kind: 'url'; readonly url: string }
	| { readonly kind: 'none' };
