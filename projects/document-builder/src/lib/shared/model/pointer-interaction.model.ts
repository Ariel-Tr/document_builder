import { IInteractionResult } from '../interfaces/interaction-result.interface';
import { IPointerModifiers } from '../interfaces/pointer-modifiers.interface';
import { IPoint } from '../interfaces/point.interface';

/**
 * One pointer gesture on the page: from pointer-down to pointer-up. Each pointer move
 * calls `update()` with the pointer's position on the page, and the result replaces the
 * previous one (it is measured from where the gesture started, not from the last move).
 *
 * Add a gesture by extending this class; the designer turns results into commands.
 */
export abstract class PointerInteraction {
	constructor(protected readonly origin: IPoint) {}

	abstract update(point: IPoint, modifiers: IPointerModifiers): IInteractionResult;
}
