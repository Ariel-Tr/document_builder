import { DOCUMENT_SCHEMA_VERSION } from '../../data/document-schema-version.data';
import { IFilledDocumentData } from '../../document/interfaces/filled-document-data.interface';
import { CompletedDocumentError } from '../../document/model/completed-document-error.model';
import { DocumentStatus } from '../../document/types/document-status.type';
import { DocumentNotFoundError } from './document-not-found-error.model';
import { MemoryDocumentStore } from './memory-document-store.model';

describe('MemoryDocumentStore', () => {
	const NOW = new Date('2026-12-22T09:00:00Z');

	function document(id: string, templateId: string, status: DocumentStatus): IFilledDocumentData {
		return {
			schemaVersion: DOCUMENT_SCHEMA_VERSION,
			id,
			templateId,
			templateVersion: 1,
			status,
			data: {},
			inputs: {},
			boxes: {},
			confirmations: [],
			createdAt: NOW.toISOString(),
			completedAt: null,
		};
	}

	it('saves, loads and lists documents, optionally for one template', async () => {
		const store = new MemoryDocumentStore(() => NOW);

		expect(await store.save(document('d-1', 't-1', 'draft'))).toEqual({
			id: 'd-1',
			templateId: 't-1',
			templateVersion: 1,
			status: 'draft',
			updatedAt: NOW.toISOString(),
		});
		await store.save(document('d-2', 't-2', 'draft'));

		expect(await store.load('d-1')).toMatchObject({ id: 'd-1', templateId: 't-1' });
		expect((await store.list()).map((summary) => summary.id)).toEqual(['d-1', 'd-2']);
		expect((await store.list('t-2')).map((summary) => summary.id)).toEqual(['d-2']);
	});

	it('deletes drafts', async () => {
		const store = new MemoryDocumentStore();
		await store.save(document('d-1', 't-1', 'draft'));

		await store.delete('d-1');

		expect(await store.list()).toEqual([]);
	});

	it('never changes or deletes a completed document', async () => {
		const store = new MemoryDocumentStore();
		await store.save(document('d-1', 't-1', 'completed'));

		await expect(store.save(document('d-1', 't-1', 'draft'))).rejects.toThrow(
			CompletedDocumentError,
		);
		await expect(store.delete('d-1')).rejects.toThrow(CompletedDocumentError);
	});

	it('reports documents it does not have', async () => {
		const store = new MemoryDocumentStore();

		await expect(store.load('missing')).rejects.toThrow(DocumentNotFoundError);
		await expect(store.delete('missing')).rejects.toThrow(DocumentNotFoundError);
	});
});
