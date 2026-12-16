import { IPropertyDescriptor } from '../interfaces/property-descriptor.interface';

/** Outline shared by every shape. */
export const SHAPE_STROKE_DESCRIPTORS: readonly IPropertyDescriptor[] = [
	{
		key: 'strokeWidth',
		labelKey: 'property.strokeWidth',
		group: 'appearance',
		editor: 'number',
		min: 0,
		max: 24,
		step: 0.25,
		defaultValue: 1,
	},
	{
		key: 'strokeStyle',
		labelKey: 'property.strokeStyle',
		group: 'appearance',
		editor: 'select',
		options: ['solid', 'dashed', 'dotted'],
		defaultValue: 'solid',
	},
];
