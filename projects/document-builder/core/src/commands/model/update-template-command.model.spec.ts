import { SequentialIdGenerator } from '../../shared/model/sequential-id-generator.model';
import { DocumentTemplate } from '../../template/model/document-template.model';
import { UpdateTemplateCommand } from './update-template-command.model';

describe('UpdateTemplateCommand', () => {
	it('renames the template and changes its page limit, restoring both on undo', () => {
		const template = DocumentTemplate.blank(new SequentialIdGenerator('id'), 'Invoice');
		const update = new UpdateTemplateCommand(template, { name: 'Quote', pageLimit: 3 });

		update.execute();
		expect([template.name, template.pageLimit]).toEqual(['Quote', 3]);

		update.undo();
		expect([template.name, template.pageLimit]).toEqual(['Invoice', null]);
		expect(update.labelKey).toBe('command.updateTemplate');
	});

	it('leaves what the patch does not name', () => {
		const template = DocumentTemplate.blank(new SequentialIdGenerator('id'), 'Invoice');

		new UpdateTemplateCommand(template, { pageLimit: 2 }).execute();

		expect(template.name).toBe('Invoice');
	});
});
