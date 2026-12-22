import { ElementRegistry } from '../../elements/model/element-registry.model';
import { SequentialIdGenerator } from '../../shared/model/sequential-id-generator.model';
import { DocumentTemplate } from '../../template/model/document-template.model';
import { ReorderElementCommand } from './reorder-element-command.model';

describe('ReorderElementCommand', () => {
	it('moves an element in the stacking order and back on undo', () => {
		const ids = new SequentialIdGenerator('id');
		const registry = ElementRegistry.withBuiltIns(ids);
		const template = DocumentTemplate.blank(ids, 'Invoice');
		const page = template.pages[0];

		for (const id of ['a', 'b', 'c']) {
			template.insertElement(page.id, registry.create('rectangle', { id }));
		}

		const reorder = new ReorderElementCommand(page, 'a', 2);
		reorder.execute();

		expect(page.elements.map((element) => element.id)).toEqual(['b', 'c', 'a']);

		reorder.undo();

		expect(page.elements.map((element) => element.id)).toEqual(['a', 'b', 'c']);
		expect(reorder.labelKey).toBe('command.reorderElement');
	});
});
