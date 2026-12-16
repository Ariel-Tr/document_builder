import { IDocumentSummary } from '../../document/interfaces/document-summary.interface';
import { IFilledDocumentData } from '../../document/interfaces/filled-document-data.interface';
import { CompletedDocumentError } from '../../document/model/completed-document-error.model';
import { IDocumentStore } from '../interfaces/document-store.interface';
import { DocumentNotFoundError } from './document-not-found-error.model';

/** An `IDocumentStore` that keeps everything in memory. For tests and prototypes. */
export class MemoryDocumentStore implements IDocumentStore {
	private readonly documents = new Map<string, { data: string; summary: IDocumentSummary }>();

	constructor(private readonly now: () => Date = () => new Date()) {}

	async save(data: IFilledDocumentData): Promise<IDocumentSummary> {
		if (this.documents.get(data.id)?.summary.status === 'completed') {
			throw new CompletedDocumentError(data.id);
		}

		const summary: IDocumentSummary = {
			id: data.id,
			templateId: data.templateId,
			templateVersion: data.templateVersion,
			status: data.status,
			updatedAt: this.now().toISOString(),
		};

		this.documents.set(data.id, { data: JSON.stringify(data), summary });

		return summary;
	}

	async load(documentId: string): Promise<unknown> {
		return JSON.parse(this.stored(documentId).data);
	}

	async list(templateId?: string): Promise<readonly IDocumentSummary[]> {
		const summaries = [...this.documents.values()].map((stored) => stored.summary);

		if (templateId === undefined) {
			return summaries;
		}

		return summaries.filter((summary) => summary.templateId === templateId);
	}

	async delete(documentId: string): Promise<void> {
		if (this.stored(documentId).summary.status === 'completed') {
			throw new CompletedDocumentError(documentId);
		}

		this.documents.delete(documentId);
	}

	private stored(documentId: string): { data: string; summary: IDocumentSummary } {
		const stored = this.documents.get(documentId);

		if (!stored) {
			throw new DocumentNotFoundError(documentId);
		}

		return stored;
	}
}
