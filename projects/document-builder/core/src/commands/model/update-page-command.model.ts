import { DocumentPage } from '../../template/model/document-page.model';
import { IPagePatch } from '../interfaces/page-patch.interface';
import { Command } from './command.model';

/** Changes a page's size, orientation or imported background. */
export class UpdatePageCommand extends Command {
	readonly labelKey = 'command.updatePage';

	private previous: Required<IPagePatch> | undefined;

	constructor(
		private readonly page: DocumentPage,
		private readonly patch: IPagePatch,
	) {
		super();
	}

	execute(): void {
		this.previous = {
			format: this.page.format,
			customSize: this.page.customSize,
			orientation: this.page.orientation,
			backgroundAssetId: this.page.backgroundAssetId,
		};
		this.apply({ ...this.previous, ...this.patch });
	}

	undo(): void {
		if (this.previous) {
			this.apply(this.previous);
		}
	}

	private apply(state: Required<IPagePatch>): void {
		this.page.setFormat(state.format, state.customSize);
		this.page.setOrientation(state.orientation);
		this.page.setBackground(state.backgroundAssetId);
	}
}
