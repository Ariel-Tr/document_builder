export class UnknownElementTypeError extends Error {
	constructor(readonly type: string) {
		super(`No element type "${type}" is registered.`);
		this.name = 'UnknownElementTypeError';
	}
}
