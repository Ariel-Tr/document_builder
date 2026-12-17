import { DocumentTemplate } from '../../template/model/document-template.model';
import { ITemplateSettingsPatch } from '../interfaces/template-settings-patch.interface';
import { Command } from './command.model';

/** Renames the template or changes its own page limit. */
export class UpdateTemplateCommand extends Command {
	readonly labelKey = 'command.updateTemplate';

	private previous: Required<ITemplateSettingsPatch> | undefined;

	constructor(
		private readonly template: DocumentTemplate,
		private readonly patch: ITemplateSettingsPatch,
	) {
		super();
	}

	execute(): void {
		this.previous = { name: this.template.name, pageLimit: this.template.pageLimit };
		this.apply({ ...this.previous, ...this.patch });
	}

	undo(): void {
		if (this.previous) {
			this.apply(this.previous);
		}
	}

	private apply(state: Required<ITemplateSettingsPatch>): void {
		this.template.rename(state.name);
		this.template.setPageLimit(state.pageLimit);
	}
}
