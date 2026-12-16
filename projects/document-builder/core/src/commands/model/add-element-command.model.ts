import { DocumentElement } from '../../elements/model/document-element.model';
import { DocumentTemplate } from '../../template/model/document-template.model';
import { Command } from './command.model';

export class AddElementCommand extends Command {
	readonly labelKey = 'command.addElement';

	constructor(
		private readonly template: DocumentTemplate,
		private readonly pageId: string,
		readonly element: DocumentElement,
		private readonly index?: number,
	) {
		super();
	}

	execute(): void {
		this.template.insertElement(this.pageId, this.element, this.index);
	}

	undo(): void {
		this.template.removeElement(this.element.id);
	}
}
