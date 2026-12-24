/** The PDF server refused a request or couldn't be reached; the message says why. */
export class PdfServerError extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'PdfServerError';
	}
}
