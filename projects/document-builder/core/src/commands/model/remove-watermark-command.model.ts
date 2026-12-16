import { IRemovedWatermark } from '../../template/interfaces/removed-watermark.interface';
import { DocumentTemplate } from '../../template/model/document-template.model';
import { Command } from './command.model';

export class RemoveWatermarkCommand extends Command {
	readonly labelKey = 'command.removeWatermark';

	private removed: IRemovedWatermark | undefined;

	constructor(
		private readonly template: DocumentTemplate,
		readonly watermarkId: string,
	) {
		super();
	}

	execute(): void {
		this.removed = this.template.removeWatermark(this.watermarkId);
	}

	undo(): void {
		if (this.removed) {
			this.template.insertWatermark(this.removed.watermark, this.removed.index);
		}
	}
}
