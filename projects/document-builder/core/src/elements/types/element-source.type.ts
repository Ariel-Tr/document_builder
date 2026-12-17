import { ElementCommonInput } from './element-common-input.type';

/** An element read from storage: ID and type are known, every other value is untrusted. */
export type ElementSource = ElementCommonInput & {
	readonly id: string;
	readonly type: string;
	readonly props: Readonly<Record<string, unknown>>;
};
