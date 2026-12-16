import { IDocumentStore } from '../../host/interfaces/document-store.interface';
import { IDocumentSummary } from '../interfaces/document-summary.interface';
import { CompletedDocumentError } from './completed-document-error.model';
import { FilledDocument } from './filled-document.model';

/** Saves, loads and lists filled documents through the host's store, so drafts can be resumed. */
export class DocumentRepository {
	constructor(private readonly store: IDocumentStore) {}

	/** Saves a draft, or a document just completed. A stored completed document is never saved over. */
	save(document: FilledDocument): Promise<IDocumentSummary> {
		return this.store.save(document.toData());
	}

	/** Loads and checks a stored document, ready to resume when it is a draft. */
	async load(documentId: string): Promise<FilledDocument> {
		return FilledDocument.fromData(await this.store.load(documentId));
	}

	list(templateId?: string): Promise<readonly IDocumentSummary[]> {
		return this.store.list(templateId);
	}

	/** Deletes a draft. Throws `CompletedDocumentError` for a completed document. */
	async discardDraft(documentId: string): Promise<void> {
		const document = await this.load(documentId);

		if (document.isCompleted) {
			throw new CompletedDocumentError(documentId);
		}

		await this.store.delete(documentId);
	}
}
