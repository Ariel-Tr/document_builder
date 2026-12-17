import { BoundFieldElement } from '../model/bound-field-element.model';
import { ElementDefinition } from '../model/element-definition.model';
import { PropertySchema } from '../model/property-schema.model';
import { BoundFieldElementProps } from '../types/bound-field-element-props.type';
import { TEXT_STYLE_DESCRIPTORS } from './text-style-descriptors.data';

export const BOUND_FIELD_ELEMENT_DEFINITION = new ElementDefinition<
	BoundFieldElementProps,
	BoundFieldElement
>({
	type: 'boundField',
	labelKey: 'element.boundField',
	schema: new PropertySchema<BoundFieldElementProps>([
		{
			key: 'path',
			labelKey: 'property.path',
			group: 'binding',
			editor: 'binding',
			defaultValue: '',
		},
		{
			key: 'placeholder',
			labelKey: 'property.placeholder',
			group: 'content',
			editor: 'text',
			defaultValue: '',
		},
		{
			key: 'prefix',
			labelKey: 'property.prefix',
			group: 'content',
			editor: 'text',
			defaultValue: '',
		},
		{
			key: 'suffix',
			labelKey: 'property.suffix',
			group: 'content',
			editor: 'text',
			defaultValue: '',
		},
		{
			key: 'format',
			labelKey: 'property.format',
			group: 'content',
			editor: 'select',
			options: ['text', 'number', 'currency'],
			defaultValue: 'text',
		},
		{
			key: 'currency',
			labelKey: 'property.currency',
			visibleWhen: { key: 'format', values: ['currency'] },
			group: 'content',
			editor: 'text',
			defaultValue: '',
		},
		{
			key: 'decimals',
			labelKey: 'property.decimals',
			visibleWhen: { key: 'format', values: ['number', 'currency'] },
			group: 'content',
			editor: 'number',
			min: -1,
			max: 6,
			step: 1,
			defaultValue: -1,
		},
		{
			key: 'editable',
			labelKey: 'property.editable',
			group: 'behaviour',
			editor: 'toggle',
			defaultValue: false,
		},
		...TEXT_STYLE_DESCRIPTORS,
	]),
	defaultCommon: { box: { x: 10, y: 10, width: 40, height: 5 } },
	factory: (state) => new BoundFieldElement(state),
});
