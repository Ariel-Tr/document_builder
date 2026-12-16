import { DocumentElement } from '../model/document-element.model';
import { PropertySchema } from '../model/property-schema.model';
import { ElementPlacement } from '../types/element-placement.type';
import { ElementProps } from '../types/element-props.type';
import { IElementCommon } from './element-common.interface';
import { IElementState } from './element-state.interface';

export interface IElementDefinitionOptions<P extends ElementProps, E extends DocumentElement<P>> {
	readonly type: string;
	readonly labelKey: string;
	readonly placement?: ElementPlacement;
	readonly schema: PropertySchema<P>;
	/** Common values for a new element of this type, on top of the shared defaults. */
	readonly defaultCommon?: Partial<IElementCommon>;
	readonly factory: (state: IElementState<P>) => E;
}
