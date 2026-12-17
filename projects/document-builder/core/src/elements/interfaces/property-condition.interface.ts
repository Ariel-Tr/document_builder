import { PropertyValue } from '../types/property-value.type';

/** Shows a property only while another property of the same element has one of `values`. */
export interface IPropertyCondition {
	/** Key of the other property, in the element's props. */
	readonly key: string;
	readonly values: readonly PropertyValue[];
}
