export class LastPageError extends Error {
	constructor() {
		super('A template needs at least one page.');
		this.name = 'LastPageError';
	}
}
