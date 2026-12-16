import { WatermarkElement } from '../../elements/model/watermark-element.model';
import { DocumentTemplate } from '../../template/model/document-template.model';
import { Command } from './command.model';

export class AddWatermarkCommand extends Command {
	readonly labelKey = 'command.addWatermark';

	constructor(
		private readonly template: DocumentTemplate,
		readonly watermark: WatermarkElement,
	) {
		super();
	}

	execute(): void {
		this.template.insertWatermark(this.watermark);
	}

	undo(): void {
		this.template.removeWatermark(this.watermark.id);
	}
}
