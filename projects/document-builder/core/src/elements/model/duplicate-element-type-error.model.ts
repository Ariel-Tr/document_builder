export class DuplicateElementTypeError extends Error {
	constructor(readonly type: string) {
		super(`An element type "${type}" is already registered.`);
		this.name = 'DuplicateElementTypeError';
	}
}
