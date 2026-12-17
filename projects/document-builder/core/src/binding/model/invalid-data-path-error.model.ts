export class InvalidDataPathError extends Error {
	constructor(readonly path: string) {
		super(
			`"${path}" is not a valid data path. Use names separated by dots, like client.address.city.`,
		);
		this.name = 'InvalidDataPathError';
	}
}
