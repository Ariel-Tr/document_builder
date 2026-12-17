import { DocumentProblemReason } from '../types/document-problem-reason.type';

/** Something that stops a document from being completed. */
export interface IDocumentProblem {
	readonly elementId: string;
	readonly reason: DocumentProblemReason;
}
