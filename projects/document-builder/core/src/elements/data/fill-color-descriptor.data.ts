import { IPropertyDescriptor } from '../interfaces/property-descriptor.interface';

export const FILL_COLOR_DESCRIPTOR: IPropertyDescriptor = {
	key: 'fillColor',
	labelKey: 'property.fillColor',
	group: 'appearance',
	editor: 'color',
	nullable: true,
	defaultValue: null,
};
