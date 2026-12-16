import { PropertySchema } from '../model/property-schema.model';
import { ElementProps } from '../types/element-props.type';
import { IElementCommon } from './element-common.interface';

/** Everything an element class needs to construct itself. */
export interface IElementState<P extends ElementProps> {
	readonly id: string;
	readonly type: string;
	readonly common: Partial<IElementCommon>;
	readonly props: Readonly<Record<string, unknown>>;
	readonly schema: PropertySchema<P>;
}
