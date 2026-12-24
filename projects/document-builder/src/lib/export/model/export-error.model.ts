/** An export failed; `key` is the translation key of the message to show. */
export class ExportError extends Error {
	constructor(readonly key: string) {
		super(key);
		this.name = 'ExportError';
	}
}
