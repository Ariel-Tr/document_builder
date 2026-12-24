/** How to render a PDF's pages. */
export interface IRasterOptions {
	/** Image resolution in dots per inch. */
	readonly dpi: number;
	/** Render at most this many pages, from the first. */
	readonly maxPages: number;
}
