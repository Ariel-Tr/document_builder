export type ImageElementProps = {
	/** `static`: an asset chosen in the designer. `data`: an image URL at `path`. `filler`: uploaded by the filler. */
	readonly source: 'static' | 'data' | 'filler';
	readonly assetId: string | null;
	readonly path: string;
	readonly fit: 'contain' | 'cover' | 'stretch';
	readonly borderWidth: number;
	readonly borderRadius: number;
	/** Largest upload the filler may add, in kilobytes. */
	readonly maxSizeKb: number;
};
