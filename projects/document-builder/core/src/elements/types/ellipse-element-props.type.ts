import { ShapeStrokeProps } from './shape-stroke-props.type';

export type EllipseElementProps = ShapeStrokeProps & {
	readonly fillColor: string | null;
};
