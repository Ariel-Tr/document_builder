import { IRemovedPage } from '../../template/interfaces/removed-page.interface';
import { DocumentTemplate } from '../../template/model/document-template.model';
import { Command } from './command.model';

/** Removes a page and its elements. `execute()` throws `LastPageError` for the only page. */
export class RemovePageCommand extends Command {
	readonly labelKey = 'command.removePage';

	private removed: IRemovedPage | undefined;

	constructor(
		private readonly template: DocumentTemplate,
		readonly pageId: string,
	) {
		super();
	}

	execute(): void {
		this.removed = this.template.removePage(this.pageId);
	}

	undo(): void {
		if (this.removed) {
			this.template.insertPage(this.removed.page, this.removed.index);
		}
	}
}
