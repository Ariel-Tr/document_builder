import { GestureKind } from '../types/gesture-kind.type';
import { ResizeHandle } from '../../shared/types/resize-handle.type';

/** A pointer-down that may start a gesture on an element or its movable area. */
export interface IGestureStart {
	readonly event: PointerEvent;
	readonly elementId: string;
	readonly kind: GestureKind;
	readonly handle: ResizeHandle | null;
	/** `true` when the gesture changes the element's movable area, not the element. */
	readonly area: boolean;
}
