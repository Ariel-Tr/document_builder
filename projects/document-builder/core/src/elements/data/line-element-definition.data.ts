import { ElementDefinition } from '../model/element-definition.model';
import { LineElement } from '../model/line-element.model';
import { PropertySchema } from '../model/property-schema.model';
import { LineElementProps } from '../types/line-element-props.type';
import { SHAPE_STROKE_DESCRIPTORS } from './shape-stroke-descriptors.data';

export const LINE_ELEMENT_DEFINITION = new ElementDefinition<LineElementProps, LineElement>({
	type: 'line',
	labelKey: 'element.line',
	schema: new PropertySchema<LineElementProps>(SHAPE_STROKE_DESCRIPTORS),
	defaultCommon: { box: { x: 10, y: 10, width: 40, height: 1 } },
	factory: (state) => new LineElement(state),
});
