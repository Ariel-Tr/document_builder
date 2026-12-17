import { DocumentPage } from '../../template/model/document-page.model';
import { Command } from './command.model';

/** Moves an element forward or back in its page's paint order. */
export class ReorderElementCommand extends Command {
	readonly labelKey = 'command.reorderElement';

	private previousIndex = -1;

	constructor(
		private readonly page: DocumentPage,
		readonly elementId: string,
		private readonly toIndex: number,
	) {
		super();
	}

	execute(): void {
		this.previousIndex = this.page.moveElement(this.elementId, this.toIndex);
	}

	undo(): void {
		if (this.previousIndex >= 0) {
			this.page.moveElement(this.elementId, this.previousIndex);
		}
	}
}
