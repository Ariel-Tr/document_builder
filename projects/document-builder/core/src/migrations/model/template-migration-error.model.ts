export class TemplateMigrationError extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'TemplateMigrationError';
	}
}
