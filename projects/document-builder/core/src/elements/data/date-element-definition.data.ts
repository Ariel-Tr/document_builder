import { DateElement } from '../model/date-element.model';
import { ElementDefinition } from '../model/element-definition.model';
import { PropertySchema } from '../model/property-schema.model';
import { DateElementProps } from '../types/date-element-props.type';
import { TEXT_STYLE_DESCRIPTORS } from './text-style-descriptors.data';

export const DATE_ELEMENT_DEFINITION = new ElementDefinition<DateElementProps, DateElement>({
	type: 'date',
	labelKey: 'element.date',
	schema: new PropertySchema<DateElementProps>([
		{
			key: 'source',
			labelKey: 'property.dateSource',
			group: 'binding',
			editor: 'select',
			options: ['data', 'filler'],
			defaultValue: 'filler',
		},
		{
			key: 'path',
			labelKey: 'property.path',
			visibleWhen: { key: 'source', values: ['data'] },
			group: 'binding',
			editor: 'binding',
			defaultValue: '',
		},
		{
			key: 'format',
			labelKey: 'property.dateFormat',
			group: 'content',
			editor: 'text',
			defaultValue: 'dd/MM/yyyy',
		},
		{
			key: 'placeholder',
			labelKey: 'property.placeholder',
			group: 'content',
			editor: 'text',
			defaultValue: '',
		},
		...TEXT_STYLE_DESCRIPTORS,
	]),
	defaultCommon: { box: { x: 10, y: 10, width: 20, height: 5 } },
	factory: (state) => new DateElement(state),
});
