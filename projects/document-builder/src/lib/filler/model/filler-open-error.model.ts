/** Opening a document failed; `key` is the translation key of the message to show. */
export class FillerOpenError extends Error {
	constructor(readonly key: string) {
		super(key);
		this.name = 'FillerOpenError';
	}
}
