import { IPoint } from '../interfaces/point.interface';
import { ResizeHandle } from '../types/resize-handle.type';

/** Which edges each handle moves: -1 the left or top edge, 1 the right or bottom edge, 0 neither. */
export const RESIZE_HANDLE_VECTORS: Readonly<Record<ResizeHandle, IPoint>> = {
	n: { x: 0, y: -1 },
	ne: { x: 1, y: -1 },
	e: { x: 1, y: 0 },
	se: { x: 1, y: 1 },
	s: { x: 0, y: 1 },
	sw: { x: -1, y: 1 },
	w: { x: -1, y: 0 },
	nw: { x: -1, y: -1 },
};
