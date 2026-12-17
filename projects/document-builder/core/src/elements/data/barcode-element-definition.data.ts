import { BarcodeElement } from '../model/barcode-element.model';
import { ElementDefinition } from '../model/element-definition.model';
import { PropertySchema } from '../model/property-schema.model';
import { BarcodeElementProps } from '../types/barcode-element-props.type';

export const BARCODE_ELEMENT_DEFINITION = new ElementDefinition<
	BarcodeElementProps,
	BarcodeElement
>({
	type: 'barcode',
	labelKey: 'element.barcode',
	schema: new PropertySchema<BarcodeElementProps>([
		{
			key: 'format',
			labelKey: 'property.barcodeFormat',
			group: 'content',
			editor: 'barcode-format',
			defaultValue: 'qr',
		},
		{
			key: 'source',
			labelKey: 'property.barcodeSource',
			group: 'binding',
			editor: 'select',
			options: ['static', 'data'],
			defaultValue: 'static',
		},
		{
			key: 'value',
			labelKey: 'property.value',
			visibleWhen: { key: 'source', values: ['static'] },
			group: 'content',
			editor: 'text',
			defaultValue: '',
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
			key: 'errorCorrection',
			labelKey: 'property.errorCorrection',
			visibleWhen: { key: 'format', values: ['qr'] },
			group: 'appearance',
			editor: 'select',
			options: ['L', 'M', 'Q', 'H'],
			defaultValue: 'M',
		},
		{
			key: 'showText',
			labelKey: 'property.showText',
			visibleWhen: { key: 'format', values: ['code128'] },
			group: 'appearance',
			editor: 'toggle',
			defaultValue: true,
		},
		{
			key: 'backgroundColor',
			labelKey: 'property.backgroundColor',
			group: 'appearance',
			editor: 'color',
			nullable: true,
			defaultValue: '#ffffff',
		},
	]),
	defaultCommon: { box: { x: 10, y: 10, width: 20, height: 14 } },
	factory: (state) => new BarcodeElement(state),
});
