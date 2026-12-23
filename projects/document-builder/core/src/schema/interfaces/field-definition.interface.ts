import { FieldType } from '../types/field-type.type';

/** One field of the host's data, for the designer's field picker. */
export interface IFieldDefinition {
	/** Dot path into the data, such as `client.address.city`. */
	readonly path: string;
	/** Name shown in the field picker. */
	readonly label: string;
	readonly type: FieldType;
	/** A sample value for previews in the designer. */
	readonly example?: string | number | boolean;
	/**
	 * ISO 4217 code such as `EUR`, for `currency` fields. A Data field element made from
	 * the field formats its value in this currency.
	 */
	readonly currency?: string;
}
