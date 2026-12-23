import { ElementDefinition } from '../model/element-definition.model';
import { ImageElement } from '../model/image-element.model';
import { PropertySchema } from '../model/property-schema.model';
import { ImageElementProps } from '../types/image-element-props.type';

export const IMAGE_ELEMENT_DEFINITION = new ElementDefinition<ImageElementProps, ImageElement>({
	type: 'image',
	labelKey: 'element.image',
	schema: new PropertySchema<ImageElementProps>([
		{
			key: 'source',
			labelKey: 'property.imageSource',
			group: 'content',
			editor: 'select',
			options: ['static', 'data', 'filler'],
			defaultValue: 'static',
		},
		{
			key: 'assetId',
			labelKey: 'property.assetId',
			visibleWhen: { key: 'source', values: ['static'] },
			group: 'content',
			editor: 'asset',
			nullable: true,
			defaultValue: null,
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
			key: 'fit',
			labelKey: 'property.fit',
			group: 'appearance',
			editor: 'select',
			options: ['contain', 'cover', 'stretch'],
			defaultValue: 'contain',
		},
		{
			key: 'borderWidth',
			labelKey: 'property.borderWidth',
			group: 'appearance',
			editor: 'number',
			min: 0,
			max: 24,
			step: 0.25,
			defaultValue: 0,
		},
		{
			key: 'borderRadius',
			labelKey: 'property.borderRadius',
			group: 'appearance',
			editor: 'number',
			min: 0,
			max: 72,
			step: 0.5,
			defaultValue: 0,
		},
		{
			key: 'maxSizeKb',
			labelKey: 'property.maxSizeKb',
			visibleWhen: { key: 'source', values: ['filler'] },
			group: 'behaviour',
			editor: 'number',
			min: 50,
			max: 20480,
			step: 50,
			defaultValue: 5120,
		},
	]),
	defaultCommon: { box: { x: 10, y: 10, width: 30, height: 20 } },
	factory: (state) => new ImageElement(state),
});
