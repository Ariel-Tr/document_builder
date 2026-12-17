export class CompletedDocumentError extends Error {
	constructor(readonly documentId: string) {
		super(`Document "${documentId}" is completed and can't change.`);
		this.name = 'CompletedDocumentError';
	}
}
