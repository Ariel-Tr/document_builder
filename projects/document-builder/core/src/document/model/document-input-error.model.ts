/** A filler value or move that the element doesn't accept. */
export class DocumentInputError extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'DocumentInputError';
	}
}
