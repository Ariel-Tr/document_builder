import { DocumentPage } from '../../template/model/document-page.model';
import { DocumentTemplate } from '../../template/model/document-template.model';
import { Command } from './command.model';

/** Adds a page. `execute()` throws `PageLimitExceededError` when the template is full. */
export class AddPageCommand extends Command {
	readonly labelKey = 'command.addPage';

	constructor(
		private readonly template: DocumentTemplate,
		readonly page: DocumentPage,
		private readonly index: number,
		private readonly hostPageLimit: number | null,
	) {
		super();
	}

	execute(): void {
		this.template.insertPage(this.page, this.index, this.hostPageLimit);
	}

	undo(): void {
		this.template.removePage(this.page.id);
	}
}
