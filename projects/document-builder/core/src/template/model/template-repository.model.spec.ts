import { ElementRegistry } from '../../elements/model/element-registry.model';
import { MemoryTemplateStore } from '../../host/model/memory-template-store.model';
import { TemplateNotFoundError } from '../../host/model/template-not-found-error.model';
import { SequentialIdGenerator } from '../../shared/model/sequential-id-generator.model';
import { DocumentTemplate } from './document-template.model';
import { TemplateRepository } from './template-repository.model';
import { TemplateSerializer } from './template-serializer.model';

describe('TemplateRepository', () => {
	function setup(): { repository: TemplateRepository; template: DocumentTemplate } {
		const ids = new SequentialIdGenerator('id');
		let minute = 0;
		const store = new MemoryTemplateStore(() => new Date(Date.UTC(2026, 11, 16, 9, minute++)));
		const repository = new TemplateRepository(
			store,
			new TemplateSerializer(ElementRegistry.withBuiltIns(ids)),
		);

		return { repository, template: DocumentTemplate.blank(ids, 'Invoice') };
	}

	it('saves every change as a new version', async () => {
		const { repository, template } = setup();

		expect((await repository.save(template)).version).toBe(1);
		expect(template.version).toBe(1);

		template.rename('Invoice v2');

		expect(await repository.save(template)).toEqual({
			templateId: template.id,
			version: 2,
			name: 'Invoice v2',
			savedAt: '2026-12-16T09:01:00.000Z',
		});
		expect(template.version).toBe(2);
	});

	it('loads the latest or a chosen version', async () => {
		const { repository, template } = setup();

		await repository.save(template);
		template.rename('Renamed');
		await repository.save(template);

		expect((await repository.load(template.id)).name).toBe('Renamed');
		expect((await repository.load(template.id, 1)).name).toBe('Invoice');
		expect((await repository.load(template.id, 1)).version).toBe(1);
	});

	it('restores an old version by saving it as the newest', async () => {
		const { repository, template } = setup();

		await repository.save(template);
		template.rename('Renamed');
		await repository.save(template);

		const restored = await repository.restore(template.id, 1);

		expect(restored.name).toBe('Invoice');
		expect(restored.version).toBe(3);
		expect((await repository.versions(template.id)).map((info) => info.name)).toEqual([
			'Invoice',
			'Renamed',
			'Invoice',
		]);
		expect(await repository.list()).toEqual([
			{
				id: template.id,
				name: 'Invoice',
				latestVersion: 3,
				updatedAt: '2026-12-16T09:02:00.000Z',
			},
		]);
	});

	it('reports missing templates and versions', async () => {
		const { repository, template } = setup();

		await expect(repository.load('missing')).rejects.toThrow(TemplateNotFoundError);
		await repository.save(template);
		await expect(repository.load(template.id, 7)).rejects.toThrow('has no version 7');
	});
});
