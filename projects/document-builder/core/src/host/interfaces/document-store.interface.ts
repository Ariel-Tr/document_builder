import { IDocumentSummary } from '../../document/interfaces/document-summary.interface';
import { IFilledDocumentData } from '../../document/interfaces/filled-document-data.interface';

/**
 * Where filled documents are kept, drafts included, so a filler can resume a draft.
 * Optional: implemented by the host.
 */
export interface IDocumentStore {
	/**
	 * Saves the document, replacing the stored copy with the same ID. Once a stored
	 * document is completed, refuse every later save with `CompletedDocumentError`.
	 */
	save(data: IFilledDocumentData): Promise<IDocumentSummary>;

	/** The stored JSON of one document. */
	load(documentId: string): Promise<unknown>;

	/** Documents filled from one template, or every document when `templateId` is left out. */
	list(templateId?: string): Promise<readonly IDocumentSummary[]>;

	/** Removes a draft. The plugin never deletes completed documents. */
	delete(documentId: string): Promise<void>;
}
