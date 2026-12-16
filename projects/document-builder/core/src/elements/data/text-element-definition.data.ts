import { ElementDefinition } from '../model/element-definition.model';
import { PropertySchema } from '../model/property-schema.model';
import { TextElement } from '../model/text-element.model';
import { TextElementProps } from '../types/text-element-props.type';
import { TEXT_STYLE_DESCRIPTORS } from './text-style-descriptors.data';

export const TEXT_ELEMENT_DEFINITION = new ElementDefinition<TextElementProps, TextElement>({
	type: 'text',
	labelKey: 'element.text',
	schema: new PropertySchema<TextElementProps>([
		{
			key: 'text',
			labelKey: 'property.text',
			group: 'content',
			editor: 'multiline',
			defaultValue: '',
		},
		...TEXT_STYLE_DESCRIPTORS,
	]),
	defaultCommon: { box: { x: 10, y: 10, width: 40, height: 6 } },
	factory: (state) => new TextElement(state),
});
