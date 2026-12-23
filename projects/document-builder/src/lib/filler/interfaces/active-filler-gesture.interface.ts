import { DocumentElement } from 'document-builder/core';
import { IPoint } from '../../shared/interfaces/point.interface';
import { PointerInteraction } from '../../shared/model/pointer-interaction.model';
import { IFillerGesture } from './filler-gesture.interface';

/** A filler gesture between pointer-down and pointer-up. */
export interface IActiveFillerGesture {
	readonly start: IFillerGesture;
	readonly element: DocumentElement;
	/** Where the pointer went down, in millimetres on the page. */
	readonly origin: IPoint;
	/** Created once the pointer has moved past the drag threshold. */
	interaction: PointerInteraction | null;
}
