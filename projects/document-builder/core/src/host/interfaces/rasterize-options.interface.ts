export interface IRasterizeOptions {
	/** Render at most this many pages; the page limit still applies after import. */
	readonly maxPages: number;
	/** Image resolution in dots per inch. */
	readonly dpi: number;
}
