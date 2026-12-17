import { ElementDefinition } from '../model/element-definition.model';
import { PropertySchema } from '../model/property-schema.model';
import { WatermarkElement } from '../model/watermark-element.model';
import { WatermarkElementProps } from '../types/watermark-element-props.type';

export const WATERMARK_ELEMENT_DEFINITION = new ElementDefinition<
	WatermarkElementProps,
	WatermarkElement
>({
	type: 'watermark',
	labelKey: 'element.watermark',
	placement: 'watermark',
	schema: new PropertySchema<WatermarkElementProps>([
		{
			key: 'content',
			labelKey: 'property.watermarkContent',
			group: 'content',
			editor: 'select',
			options: ['text', 'image'],
			defaultValue: 'text',
		},
		{
			key: 'text',
			labelKey: 'property.text',
			group: 'content',
			editor: 'multiline',
			defaultValue: '',
		},
		{
			key: 'assetId',
			labelKey: 'property.assetId',
			group: 'content',
			editor: 'asset',
			nullable: true,
			defaultValue: null,
		},
		{
			key: 'fontFamily',
			labelKey: 'property.fontFamily',
			group: 'text',
			editor: 'select',
			options: ['sans', 'serif', 'mono'],
			defaultValue: 'sans',
		},
		{
			key: 'fontSize',
			labelKey: 'property.fontSize',
			group: 'text',
			editor: 'number',
			min: 8,
			max: 400,
			step: 1,
			defaultValue: 72,
		},
		{
			key: 'fontWeight',
			labelKey: 'property.fontWeight',
			group: 'text',
			editor: 'select',
			options: ['normal', 'medium', 'semibold', 'bold'],
			defaultValue: 'bold',
		},
		{
			key: 'layout',
			labelKey: 'property.watermarkLayout',
			group: 'layout',
			editor: 'select',
			options: ['centred', 'tiled'],
			defaultValue: 'centred',
		},
		{
			key: 'tileGap',
			labelKey: 'property.tileGap',
			group: 'layout',
			editor: 'number',
			min: 0,
			max: 200,
			step: 1,
			defaultValue: 48,
		},
		{
			key: 'pageScope',
			labelKey: 'property.pageScope',
			group: 'layout',
			editor: 'select',
			options: ['all', 'selected'],
			defaultValue: 'all',
		},
		{
			key: 'pageIds',
			labelKey: 'property.pageIds',
			group: 'layout',
			editor: 'pages',
			defaultValue: [],
		},
		{
			key: 'layer',
			labelKey: 'property.layer',
			group: 'layout',
			editor: 'select',
			options: ['above', 'below'],
			defaultValue: 'above',
		},
	]),
	defaultCommon: {
		box: { x: 15, y: 40, width: 70, height: 20 },
		rotation: 315,
		opacity: 0.12,
	},
	factory: (state) => new WatermarkElement(state),
});
