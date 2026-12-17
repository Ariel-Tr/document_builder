import { BindingResolver } from '../../binding/model/binding-resolver.model';
import { ValueFormatter } from '../../binding/model/value-formatter.model';
import { ElementRegistry } from '../../elements/model/element-registry.model';
import { DocumentNotFoundError } from '../../host/model/document-not-found-error.model';
import { MemoryDocumentStore } from '../../host/model/memory-document-store.model';
import { SequentialIdGenerator } from '../../shared/model/sequential-id-generator.model';
import { DocumentPage } from '../../template/model/document-page.model';
import { DocumentTemplate } from '../../template/model/document-template.model';
import { CompletedDocumentError } from './completed-document-error.model';
import { DocumentRepository } from './document-repository.model';
import { FilledDocument } from './filled-document.model';

describe('DocumentRepository', () => {
	const context = { resolver: new BindingResolver({}), formatter: new ValueFormatter('en-GB') };

	function setup(): {
		repository: DocumentRepository;
		template: DocumentTemplate;
		ids: SequentialIdGenerator;
	} {
		const ids = new SequentialIdGenerator('id');
		const date = ElementRegistry.withBuiltIns(ids).create('date', {
			id: 'date',
			props: { source: 'filler' },
		});
		const template = new DocumentTemplate({
			id: 'tpl',
			name: 'Form',
			version: 1,
			pages: [new DocumentPage({ id: 'p-1', elements: [date] })],
		});
		let minute = 0;
		const store = new MemoryDocumentStore(() => new Date(Date.UTC(2026, 11, 16, 9, minute++)));

		return { repository: new DocumentRepository(store), template, ids };
	}

	it('saves a draft and resumes it later', async () => {
		const { repository, template, ids } = setup();
		const draft = FilledDocument.start(template, { client: 'Ada' }, ids);

		draft.setInput(template.elements()[0], { kind: 'date', value: '2026-12-16' });

		expect(await repository.save(draft)).toEqual({
			id: draft.id,
			templateId: 'tpl',
			templateVersion: 1,
			status: 'draft',
			updatedAt: '2026-12-16T09:00:00.000Z',
		});

		const resumed = await repository.load(draft.id);

		expect(resumed.toData()).toEqual(draft.toData());
		expect(resumed.input('date')).toEqual({ kind: 'date', value: '2026-12-16' });
	});

	it('lists documents, optionally for one template', async () => {
		const { repository, template, ids } = setup();

		await repository.save(FilledDocument.start(template, {}, ids));
		await repository.save(FilledDocument.start(template, {}, ids));

		expect(await repository.list('tpl')).toHaveLength(2);
		expect(await repository.list('other')).toEqual([]);
		expect(await repository.list()).toHaveLength(2);
	});

	it('never saves over or deletes a completed document', async () => {
		const { repository, template, ids } = setup();
		const document = FilledDocument.start(template, {}, ids);
		const staleCopy = FilledDocument.fromData(document.toData());

		document.complete(template, context);
		await repository.save(document);

		await expect(repository.save(staleCopy)).rejects.toThrow(CompletedDocumentError);
		await expect(repository.discardDraft(document.id)).rejects.toThrow(CompletedDocumentError);
		expect((await repository.load(document.id)).isCompleted).toBe(true);
	});

	it('discards drafts', async () => {
		const { repository, template, ids } = setup();
		const draft = FilledDocument.start(template, {}, ids);

		await repository.save(draft);
		await repository.discardDraft(draft.id);

		await expect(repository.load(draft.id)).rejects.toThrow(DocumentNotFoundError);
		await expect(repository.discardDraft(draft.id)).rejects.toThrow(DocumentNotFoundError);
	});
});
