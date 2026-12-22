import { DOCUMENT_SCHEMA_VERSION } from '../../data/document-schema-version.data';
import { ITemplateData } from '../../template/interfaces/template-data.interface';
import { MemoryTemplateStore } from './memory-template-store.model';
import { TemplateNotFoundError } from './template-not-found-error.model';

describe('MemoryTemplateStore', () => {
	const NOW = new Date('2026-12-22T09:00:00Z');

	function template(name: string): ITemplateData {
		return {
			schemaVersion: DOCUMENT_SCHEMA_VERSION,
			id: 't-1',
			name,
			version: 0,
			pageLimit: null,
			pages: [],
			watermarks: [],
		};
	}

	it('saves numbered versions and loads the latest or a given one', async () => {
		const store = new MemoryTemplateStore(() => NOW);

		expect(await store.save(template('Draft'))).toEqual({
			templateId: 't-1',
			version: 1,
			name: 'Draft',
			savedAt: NOW.toISOString(),
		});
		await store.save(template('Invoice'));

		expect(await store.load('t-1')).toMatchObject({ name: 'Invoice', version: 2 });
		expect(await store.load('t-1', 1)).toMatchObject({ name: 'Draft', version: 1 });
		expect((await store.versions('t-1')).map((info) => info.version)).toEqual([1, 2]);
	});

	it('lists each template once, by its latest version', async () => {
		const store = new MemoryTemplateStore(() => NOW);
		await store.save(template('Draft'));
		await store.save(template('Invoice'));

		expect(await store.list()).toEqual([
			{ id: 't-1', name: 'Invoice', latestVersion: 2, updatedAt: NOW.toISOString() },
		]);
	});

	it('hands out copies, so changing a loaded template changes nothing stored', async () => {
		const store = new MemoryTemplateStore();
		await store.save(template('Draft'));
		const loaded = await store.load('t-1');

		if (typeof loaded !== 'object' || loaded === null) {
			throw new Error('Expected the template data.');
		}

		Object.assign(loaded, { name: 'Changed' });

		expect(await store.load('t-1')).toMatchObject({ name: 'Draft' });
	});

	it('reports templates and versions it does not have', async () => {
		const store = new MemoryTemplateStore();
		await store.save(template('Draft'));

		await expect(store.load('missing')).rejects.toThrow(TemplateNotFoundError);
		await expect(store.load('t-1', 5)).rejects.toThrow(TemplateNotFoundError);
		await expect(store.versions('missing')).rejects.toThrow(TemplateNotFoundError);
	});
});
