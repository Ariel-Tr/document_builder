import { DocumentTemplate } from '../../template/model/document-template.model';
import { IElementLocation } from '../../template/interfaces/element-location.interface';
import { Command } from './command.model';

export class RemoveElementCommand extends Command {
	readonly labelKey = 'command.removeElement';

	private removed: IElementLocation | undefined;

	constructor(
		private readonly template: DocumentTemplate,
		readonly elementId: string,
	) {
		super();
	}

	execute(): void {
		this.removed = this.template.removeElement(this.elementId);
	}

	undo(): void {
		if (this.removed) {
			this.template.insertElement(
				this.removed.page.id,
				this.removed.element,
				this.removed.index,
			);
		}
	}
}
