import { SequentialIdGenerator } from '../../shared/model/sequential-id-generator.model';
import { DocumentPage } from '../../template/model/document-page.model';
import { DocumentTemplate } from '../../template/model/document-template.model';
import { MovePageCommand } from './move-page-command.model';

describe('MovePageCommand', () => {
	it('moves a page and back on undo', () => {
		const template = DocumentTemplate.blank(new SequentialIdGenerator('id'), 'Invoice');
		const [first] = template.pages;
		const second = new DocumentPage({ id: 'p-2' });
		template.insertPage(second, 1);
		const move = new MovePageCommand(template, 'p-2', 0);

		move.execute();
		expect(template.pages).toEqual([second, first]);

		move.undo();
		expect(template.pages).toEqual([first, second]);
		expect(move.labelKey).toBe('command.movePage');
	});
});
