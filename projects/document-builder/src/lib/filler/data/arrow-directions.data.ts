import { IPoint } from '../../shared/interfaces/point.interface';

/** Which way each arrow key moves or grows an element. */
export const ARROW_DIRECTIONS: Readonly<Record<string, IPoint>> = {
	ArrowLeft: { x: -1, y: 0 },
	ArrowRight: { x: 1, y: 0 },
	ArrowUp: { x: 0, y: -1 },
	ArrowDown: { x: 0, y: 1 },
};
