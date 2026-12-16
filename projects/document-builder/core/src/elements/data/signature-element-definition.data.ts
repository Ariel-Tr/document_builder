import { ElementDefinition } from '../model/element-definition.model';
import { PropertySchema } from '../model/property-schema.model';
import { SignatureElement } from '../model/signature-element.model';
import { SignatureElementProps } from '../types/signature-element-props.type';

export const SIGNATURE_ELEMENT_DEFINITION = new ElementDefinition<
	SignatureElementProps,
	SignatureElement
>({
	type: 'signature',
	labelKey: 'element.signature',
	schema: new PropertySchema<SignatureElementProps>([
		{
			key: 'role',
			labelKey: 'property.role',
			group: 'content',
			editor: 'text',
			defaultValue: '',
		},
		{
			key: 'stampDate',
			labelKey: 'property.stampDate',
			group: 'content',
			editor: 'toggle',
			defaultValue: false,
		},
		{
			key: 'inkWidth',
			labelKey: 'property.inkWidth',
			group: 'appearance',
			editor: 'number',
			min: 0.5,
			max: 6,
			step: 0.25,
			defaultValue: 1.5,
		},
		{
			key: 'confirmation',
			labelKey: 'property.confirmation',
			group: 'behaviour',
			editor: 'select',
			options: ['off', 'preferred', 'required'],
			defaultValue: 'preferred',
		},
	]),
	defaultCommon: { box: { x: 10, y: 80, width: 35, height: 8 } },
	factory: (state) => new SignatureElement(state),
});
