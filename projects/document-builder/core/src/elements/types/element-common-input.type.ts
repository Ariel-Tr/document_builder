import { IElementCommon } from '../interfaces/element-common.interface';

/** Common element values from an untrusted source: the keys are known, the values are not. */
export type ElementCommonInput = { readonly [K in keyof IElementCommon]?: unknown };
