import { IElementCommon } from './element-common.interface';

/** Starting values for a new element. Anything left out takes the element type's default. */
export interface IElementInit extends Partial<IElementCommon> {
	readonly id?: string;
	readonly props?: Readonly<Record<string, unknown>>;
}
