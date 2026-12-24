/** The PDF couldn't be read or rendered. */
export class RasterizeError extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'RasterizeError';
	}
}
