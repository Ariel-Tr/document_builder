import { ElementProps } from '../types/element-props.type';
import { IElementCommon } from './element-common.interface';

/** An element as saved in a template. */
export interface IElementData<P extends ElementProps = ElementProps> extends IElementCommon {
	readonly id: string;
	readonly type: string;
	readonly props: P;
}
