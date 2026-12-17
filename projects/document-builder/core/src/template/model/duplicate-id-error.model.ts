export class DuplicateIdError extends Error {
	constructor(readonly id: string) {
		super(`"${id}" is already used in this template.`);
		this.name = 'DuplicateIdError';
	}
}
