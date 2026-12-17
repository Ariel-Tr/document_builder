/** Outline shared by every shape. The stroke colour is the element's `color`. */
export type ShapeStrokeProps = {
	readonly strokeWidth: number;
	readonly strokeStyle: 'solid' | 'dashed' | 'dotted';
};
