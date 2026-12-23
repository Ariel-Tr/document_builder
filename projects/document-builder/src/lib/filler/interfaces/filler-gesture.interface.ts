import { ResizeHandle } from '../../shared/types/resize-handle.type';
import { FillerGestureKind } from '../types/filler-gesture-kind.type';

/** A pointer pressed on a movable element's grip, body or resize handle. */
export interface IFillerGesture {
	readonly event: PointerEvent;
	readonly elementId: string;
	readonly kind: FillerGestureKind;
	/** The resize handle, or `null` for a move. */
	readonly handle: ResizeHandle | null;
}
