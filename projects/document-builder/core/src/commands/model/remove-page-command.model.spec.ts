import { SequentialIdGenerator } from '../../shared/model/sequential-id-generator.model';
import { DocumentPage } from '../../template/model/document-page.model';
import { DocumentTemplate } from '../../template/model/document-template.model';
import { LastPageError } from '../../template/model/last-page-error.model';
import { RemovePageCommand } from './remove-page-command.model';

describe('RemovePageCommand', () => {
	it('removes a page and puts it back where it was on undo', () => {
		const template = DocumentTemplate.blank(new SequentialIdGenerator('id'), 'Invoice');
		const [first] = template.pages;
		const second = new DocumentPage({ id: 'p-2' });
		template.insertPage(second, 1);
		const remove = new RemovePageCommand(template, first.id);

		remove.execute();
		expect(template.pages).toEqual([second]);

		remove.undo();
		expect(template.pages).toEqual([first, second]);
		expect(remove.labelKey).toBe('command.removePage');
	});

	it('refuses to remove the last page', () => {
		const template = DocumentTemplate.blank(new SequentialIdGenerator('id'), 'Invoice');

		expect(() => new RemovePageCommand(template, template.pages[0].id).execute()).toThrow(
			LastPageError,
		);
	});
});
