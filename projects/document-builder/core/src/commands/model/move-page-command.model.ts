import { DocumentTemplate } from '../../template/model/document-template.model';
import { Command } from './command.model';

export class MovePageCommand extends Command {
	readonly labelKey = 'command.movePage';

	private previousIndex = -1;

	constructor(
		private readonly template: DocumentTemplate,
		readonly pageId: string,
		private readonly toIndex: number,
	) {
		super();
	}

	execute(): void {
		this.previousIndex = this.template.movePage(this.pageId, this.toIndex);
	}

	undo(): void {
		if (this.previousIndex >= 0) {
			this.template.movePage(this.pageId, this.previousIndex);
		}
	}
}
