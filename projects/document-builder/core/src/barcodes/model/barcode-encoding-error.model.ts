/** The value can't be encoded in this format: empty, too long or unsupported characters. */
export class BarcodeEncodingError extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'BarcodeEncodingError';
	}
}
