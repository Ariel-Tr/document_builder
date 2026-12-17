/** One PDF page rendered as an image. */
export interface IRasterizedPage {
	readonly image: Blob;
	readonly widthMm: number;
	readonly heightMm: number;
}
