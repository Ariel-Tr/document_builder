import { ElementRegistry } from '../../elements/model/element-registry.model';
import { SequentialIdGenerator } from '../../shared/model/sequential-id-generator.model';
import { DocumentTemplate } from '../../template/model/document-template.model';
import { AddElementCommand } from './add-element-command.model';

describe('AddElementCommand', () => {
	const ids = new SequentialIdGenerator('id');
	const registry = ElementRegistry.withBuiltIns(ids);

	it('adds an element at the end of a page, or at an index, and takes it away on undo', () => {
		const template = DocumentTemplate.blank(ids, 'Invoice');
		const page = template.pages[0];
		const first = registry.create('rectangle');
		const second = registry.create('rectangle');
		const add = new AddElementCommand(template, page.id, first);

		add.execute();
		new AddElementCommand(template, page.id, second, 0).execute();

		expect(page.elements).toEqual([second, first]);
		expect(add.labelKey).toBe('command.addElement');

		add.undo();

		expect(page.elements).toEqual([second]);
	});
});
