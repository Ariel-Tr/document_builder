export class DataSchemaError extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'DataSchemaError';
	}
}
