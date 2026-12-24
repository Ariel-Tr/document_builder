import { FontStyleKind } from '../types/font-style-kind.type';
import { IWeightRange } from './weight-range.interface';
import { UnicodeRange } from '../model/unicode-range.model';

/** The descriptors of one `@font-face` rule. */
export interface IFontFaceInit {
	readonly family: string;
	readonly style: FontStyleKind;
	readonly weight: IWeightRange;
	/** `null` covers every character. */
	readonly unicodeRange: UnicodeRange | null;
	/** Absolute URL of the font file. */
	readonly url: string;
	/** The `format()` hint, such as `woff2`, or `null`. */
	readonly format: string | null;
	/** The `font-display` value, or an empty string. */
	readonly display: string;
}
