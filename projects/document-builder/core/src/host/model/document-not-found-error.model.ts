export class DocumentNotFoundError extends Error {
	constructor(readonly documentId: string) {
		super(`There is no document "${documentId}".`);
		this.name = 'DocumentNotFoundError';
	}
}
