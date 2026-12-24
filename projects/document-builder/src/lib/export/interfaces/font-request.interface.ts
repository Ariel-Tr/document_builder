import { FontStyleKind } from '../types/font-style-kind.type';

/** A font that text on the pages asks for: the family stack, weight and style. */
export interface IFontRequest {
	/** Family names in order, without quotes. */
	readonly families: readonly string[];
	readonly weight: number;
	readonly style: FontStyleKind;
}
