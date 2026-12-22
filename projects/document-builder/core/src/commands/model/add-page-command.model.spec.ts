import { SequentialIdGenerator } from '../../shared/model/sequential-id-generator.model';
import { DocumentPage } from '../../template/model/document-page.model';
import { DocumentTemplate } from '../../template/model/document-template.model';
import { PageLimitExceededError } from '../../template/model/page-limit-exceeded-error.model';
import { AddPageCommand } from './add-page-command.model';

describe('AddPageCommand', () => {
	it('adds a page at an index and takes it away on undo', () => {
		const template = DocumentTemplate.blank(new SequentialIdGenerator('id'), 'Invoice');
		const [first] = template.pages;
		const page = new DocumentPage({ id: 'p-2' });
		const add = new AddPageCommand(template, page, 0, null);

		add.execute();
		expect(template.pages).toEqual([page, first]);

		add.undo();
		expect(template.pages).toEqual([first]);
		expect(add.labelKey).toBe('command.addPage');
	});

	it("refuses a page over the template's or the host's limit", () => {
		const template = DocumentTemplate.blank(new SequentialIdGenerator('id'), 'Invoice');

		expect(() =>
			new AddPageCommand(template, new DocumentPage({ id: 'x' }), 1, 1).execute(),
		).toThrow(PageLimitExceededError);

		template.setPageLimit(1);

		expect(() =>
			new AddPageCommand(template, new DocumentPage({ id: 'y' }), 1, null).execute(),
		).toThrow(PageLimitExceededError);
	});
});
