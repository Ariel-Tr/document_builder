import { IGuide } from './guide.interface';
import { IInteractionChange } from './interaction-change.interface';

export interface IInteractionResult {
	readonly changes: readonly IInteractionChange[];
	/** Alignment guides to show while the pointer is down. */
	readonly guides: readonly IGuide[];
}
