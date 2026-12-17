import { IDocumentProblem } from '../interfaces/document-problem.interface';

export class IncompleteDocumentError extends Error {
	constructor(readonly problems: readonly IDocumentProblem[]) {
		super(
			`The document can't be completed: ${problems.length} element(s) still need attention.`,
		);
		this.name = 'IncompleteDocumentError';
	}
}
