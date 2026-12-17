import { ElementDefinition } from '../model/element-definition.model';
import { EllipseElement } from '../model/ellipse-element.model';
import { PropertySchema } from '../model/property-schema.model';
import { EllipseElementProps } from '../types/ellipse-element-props.type';
import { FILL_COLOR_DESCRIPTOR } from './fill-color-descriptor.data';
import { SHAPE_STROKE_DESCRIPTORS } from './shape-stroke-descriptors.data';

export const ELLIPSE_ELEMENT_DEFINITION = new ElementDefinition<
	EllipseElementProps,
	EllipseElement
>({
	type: 'ellipse',
	labelKey: 'element.ellipse',
	schema: new PropertySchema<EllipseElementProps>([
		FILL_COLOR_DESCRIPTOR,
		...SHAPE_STROKE_DESCRIPTORS,
	]),
	defaultCommon: { box: { x: 10, y: 10, width: 20, height: 15 } },
	factory: (state) => new EllipseElement(state),
});
