import { IElementCommon } from '../../elements/interfaces/element-common.interface';
import { PropertyValue } from '../../elements/types/property-value.type';

/** A change to an element's common state and/or props. */
export interface IElementPatch {
	readonly common?: Partial<IElementCommon>;
	readonly props?: Readonly<Record<string, PropertyValue | undefined>>;
}
