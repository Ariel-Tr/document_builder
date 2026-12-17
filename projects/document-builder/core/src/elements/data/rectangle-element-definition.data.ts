import { ElementDefinition } from '../model/element-definition.model';
import { PropertySchema } from '../model/property-schema.model';
import { RectangleElement } from '../model/rectangle-element.model';
import { RectangleElementProps } from '../types/rectangle-element-props.type';
import { FILL_COLOR_DESCRIPTOR } from './fill-color-descriptor.data';
import { SHAPE_STROKE_DESCRIPTORS } from './shape-stroke-descriptors.data';

export const RECTANGLE_ELEMENT_DEFINITION = new ElementDefinition<
	RectangleElementProps,
	RectangleElement
>({
	type: 'rectangle',
	labelKey: 'element.rectangle',
	schema: new PropertySchema<RectangleElementProps>([
		FILL_COLOR_DESCRIPTOR,
		...SHAPE_STROKE_DESCRIPTORS,
		{
			key: 'cornerRadius',
			labelKey: 'property.cornerRadius',
			group: 'appearance',
			editor: 'number',
			min: 0,
			max: 72,
			step: 0.5,
			defaultValue: 0,
		},
	]),
	defaultCommon: { box: { x: 10, y: 10, width: 30, height: 15 } },
	factory: (state) => new RectangleElement(state),
});
