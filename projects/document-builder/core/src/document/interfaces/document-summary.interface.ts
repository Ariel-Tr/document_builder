import { DocumentStatus } from '../types/document-status.type';

/** A filled document in a list. */
export interface IDocumentSummary {
	readonly id: string;
	readonly templateId: string;
	readonly templateVersion: number;
	readonly status: DocumentStatus;
	/** ISO timestamp of the last save. */
	readonly updatedAt: string;
}
