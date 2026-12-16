import { IPropertyDescriptor } from '../interfaces/property-descriptor.interface';

/**
 * Panel editors for the common state every element has (`IElementCommon`).
 * Position and size are edited on the page, so they aren't listed here.
 */
export const COMMON_PROPERTY_DESCRIPTORS: readonly IPropertyDescriptor[] = [
	{
		key: 'label',
		labelKey: 'property.label',
		group: 'behaviour',
		editor: 'text',
		defaultValue: '',
	},
	{
		key: 'color',
		labelKey: 'property.color',
		group: 'appearance',
		editor: 'color',
		defaultValue: '#222831',
	},
	{
		key: 'opacity',
		labelKey: 'property.opacity',
		group: 'appearance',
		editor: 'number',
		min: 0,
		max: 1,
		step: 0.05,
		defaultValue: 1,
	},
	{
		key: 'rotation',
		labelKey: 'property.rotation',
		group: 'layout',
		editor: 'number',
		min: 0,
		max: 359,
		step: 1,
		defaultValue: 0,
	},
	{
		key: 'required',
		labelKey: 'property.required',
		group: 'behaviour',
		editor: 'toggle',
		defaultValue: false,
	},
	{
		key: 'fillerMovable',
		labelKey: 'property.fillerMovable',
		group: 'behaviour',
		editor: 'toggle',
		defaultValue: false,
	},
	{
		key: 'tabOrder',
		labelKey: 'property.tabOrder',
		group: 'behaviour',
		editor: 'number',
		min: 0,
		max: 999,
		step: 1,
		nullable: true,
		defaultValue: null,
	},
];
