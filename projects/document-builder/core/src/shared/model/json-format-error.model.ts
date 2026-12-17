/** Stored JSON doesn't have the expected shape. */
export class JsonFormatError extends Error {
	constructor(
		readonly path: string,
		readonly expected: string,
	) {
		super(`Expected ${path} to be ${expected}.`);
		this.name = 'JsonFormatError';
	}
}
