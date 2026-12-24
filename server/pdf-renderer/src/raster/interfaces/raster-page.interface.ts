/** One PDF page as a PNG, with the page's size. */
export interface IRasterPage {
	readonly png: Buffer;
	readonly widthMm: number;
	readonly heightMm: number;
}
