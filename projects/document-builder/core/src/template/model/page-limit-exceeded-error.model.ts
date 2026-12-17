export class PageLimitExceededError extends Error {
	constructor(readonly limit: number) {
		super(`This template can't have more than ${limit} pages.`);
		this.name = 'PageLimitExceededError';
	}
}
