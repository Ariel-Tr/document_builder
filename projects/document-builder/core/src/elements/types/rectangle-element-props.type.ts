import { ShapeStrokeProps } from './shape-stroke-props.type';

export type RectangleElementProps = ShapeStrokeProps & {
	readonly fillColor: string | null;
	readonly cornerRadius: number;
};
