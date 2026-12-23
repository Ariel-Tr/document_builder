import { PropertyEditor } from '../types/property-editor.type';
import { PropertyGroup } from '../types/property-group.type';
import { PropertyValue } from '../types/property-value.type';
import { IPropertyCondition } from './property-condition.interface';

/** One editable property of an element type: its default, its limits and how the panel edits it. */
export interface IPropertyDescriptor {
	/** Key in the element's props. */
	readonly key: string;
	/** Translation key for the panel label. Options use `<labelKey>.<option>`. */
	readonly labelKey: string;
	readonly group: PropertyGroup;
	readonly editor: PropertyEditor;
	readonly defaultValue: PropertyValue;
	/** Allowed values for `select` editors. */
	readonly options?: readonly string[];
	readonly min?: number;
	readonly max?: number;
	readonly step?: number;
	/** Whether `null` is allowed, for example "no background colour". */
	readonly nullable?: boolean;
	/** Shows the property only while another prop has one of the listed values. */
	readonly visibleWhen?: IPropertyCondition;
	/**
	 * Set when a change shows this property while it still holds `defaultValue`, so the
	 * change is visible: choosing a border style gives a border width of 0 a width of 1 pt.
	 */
	readonly shownValue?: PropertyValue;
}
