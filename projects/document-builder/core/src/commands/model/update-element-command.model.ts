import { IElementCommon } from '../../elements/interfaces/element-common.interface';
import { DocumentElement } from '../../elements/model/document-element.model';
import { ElementProps } from '../../elements/types/element-props.type';
import { IElementPatch } from '../interfaces/element-patch.interface';
import { Command } from './command.model';

/**
 * Changes an element's common state and/or props: move, resize, rotate, restyle.
 * Commands with the same `gesture` on the same element merge into one undo step.
 */
export class UpdateElementCommand extends Command {
	readonly labelKey = 'command.updateElement';

	private previousCommon: Partial<IElementCommon> = {};
	private previousProps: Partial<ElementProps> = {};

	constructor(
		readonly element: DocumentElement,
		private patch: IElementPatch,
		readonly gesture: string | null = null,
	) {
		super();
	}

	execute(): void {
		const replacedCommon = this.element.updateCommon(this.patch.common ?? {});
		const replacedProps = this.element.updateProps(this.patch.props ?? {});

		// Keep the oldest value per key, so a merged gesture undoes to where it started.
		this.previousCommon = { ...replacedCommon, ...this.previousCommon };
		this.previousProps = { ...replacedProps, ...this.previousProps };
	}

	undo(): void {
		this.element.updateCommon(this.previousCommon);
		this.element.updateProps(this.previousProps);
	}

	override canMerge(next: Command): boolean {
		return (
			next instanceof UpdateElementCommand &&
			next.element === this.element &&
			this.gesture !== null &&
			next.gesture === this.gesture
		);
	}

	override merge(next: Command): void {
		if (!(next instanceof UpdateElementCommand)) {
			return;
		}

		this.previousCommon = { ...next.previousCommon, ...this.previousCommon };
		this.previousProps = { ...next.previousProps, ...this.previousProps };
		this.patch = {
			common: { ...this.patch.common, ...next.patch.common },
			props: { ...this.patch.props, ...next.patch.props },
		};
	}
}
