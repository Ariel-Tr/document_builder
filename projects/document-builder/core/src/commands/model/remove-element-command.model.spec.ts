import { ElementRegistry } from '../../elements/model/element-registry.model';
import { SequentialIdGenerator } from '../../shared/model/sequential-id-generator.model';
import { DocumentTemplate } from '../../template/model/document-template.model';
import { RemoveElementCommand } from './remove-element-command.model';

describe('RemoveElementCommand', () => {
	it('removes an element and puts it back where it was on undo', () => {
		const ids = new SequentialIdGenerator('id');
		const registry = ElementRegistry.withBuiltIns(ids);
		const template = DocumentTemplate.blank(ids, 'Invoice');
		const page = template.pages[0];
		const elements = ['a', 'b', 'c'].map((id) => registry.create('rectangle', { id }));

		for (const element of elements) {
			template.insertElement(page.id, element);
		}

		const remove = new RemoveElementCommand(template, 'b');
		remove.execute();

		expect(page.elements.map((element) => element.id)).toEqual(['a', 'c']);

		remove.undo();

		expect(page.elements).toEqual(elements);
		expect(remove.labelKey).toBe('command.removeElement');
	});
});
