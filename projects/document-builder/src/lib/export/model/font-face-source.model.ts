import { IFontFaceInit } from '../interfaces/font-face-init.interface';
import { IWeightRange } from '../interfaces/weight-range.interface';
import { FontStyleKind } from '../types/font-style-kind.type';
import { UnicodeRange } from './unicode-range.model';

/**
 * One font file from an `@font-face` rule: its family, style, weights and characters,
 * and where it is. It writes the rule again with the file inlined.
 */
export class FontFaceSource {
	private static readonly SOURCE =
		/url\(\s*(['"]?)(.*?)\1\s*\)(?:\s*format\(\s*['"]?([^'")]+)['"]?\s*\))?/i;
	private static readonly NAMED_WEIGHTS: Readonly<Record<string, number>> = {
		normal: 400,
		bold: 700,
	};

	readonly family: string;
	readonly style: FontStyleKind;
	readonly weight: IWeightRange;
	readonly unicodeRange: UnicodeRange | null;
	readonly url: string;
	readonly format: string | null;
	readonly display: string;

	constructor(init: IFontFaceInit) {
		this.family = init.family;
		this.style = init.style;
		this.weight = init.weight;
		this.unicodeRange = init.unicodeRange;
		this.url = init.url;
		this.format = init.format;
		this.display = init.display;
	}

	/**
	 * Reads an `@font-face` rule; its first `url()` source is resolved against `baseUrl`.
	 * `null` when the rule has no family or no URL source.
	 */
	static fromRule(rule: CSSFontFaceRule, baseUrl: string): FontFaceSource | null {
		const family = FontFaceSource.unquote(rule.style.getPropertyValue('font-family'));
		const source = FontFaceSource.SOURCE.exec(rule.style.getPropertyValue('src'));

		if (family === '' || !source || source[2].trim() === '') {
			return null;
		}

		let url: string;

		try {
			url = new URL(source[2].trim(), baseUrl).href;
		} catch {
			return null;
		}

		return new FontFaceSource({
			family,
			style: FontFaceSource.parseStyle(rule.style.getPropertyValue('font-style')),
			weight: FontFaceSource.parseWeight(rule.style.getPropertyValue('font-weight')),
			unicodeRange: UnicodeRange.parse(rule.style.getPropertyValue('unicode-range')),
			url,
			format: source[3]?.trim() ?? null,
			display: rule.style.getPropertyValue('font-display').trim(),
		});
	}

	/** A family name without its quotes, as `font-family` lists and `@font-face` rules write it. */
	static unquote(family: string): string {
		return family
			.trim()
			.replace(/^(['"])(.*)\1$/, '$2')
			.trim();
	}

	/** `italic`, `oblique` (with or without an angle) or `normal`. */
	static parseStyle(value: string): FontStyleKind {
		const style = value.trim().toLowerCase();

		if (style === 'italic') {
			return 'italic';
		}

		if (style.startsWith('oblique')) {
			return 'oblique';
		}

		return 'normal';
	}

	/** A weight (`700`, `bold`) or a variable font's range (`100 900`); 400 when unreadable. */
	static parseWeight(value: string): IWeightRange {
		const weights = value
			.trim()
			.toLowerCase()
			.split(/\s+/)
			.map((part) => FontFaceSource.NAMED_WEIGHTS[part] ?? Number(part))
			.filter((weight) => Number.isFinite(weight) && weight >= 1 && weight <= 1000);

		if (weights.length === 0) {
			return { min: 400, max: 400 };
		}

		return { min: Math.min(...weights), max: Math.max(...weights) };
	}

	isFamily(family: string): boolean {
		return this.family.toLowerCase() === family.toLowerCase();
	}

	/** Whether the file has a glyph for any of the characters (no range covers them all). */
	coversAny(codePoints: Iterable<number>): boolean {
		return this.unicodeRange?.coversAny(codePoints) ?? true;
	}

	/** The `@font-face` rule with `src` pointing at `src`: a data URL, or the file's own URL. */
	toCss(src: string): string {
		const descriptors = [
			`font-family: ${JSON.stringify(this.family)}`,
			`font-style: ${this.style}`,
			`font-weight: ${this.weightText()}`,
			`src: ${this.sourceText(src)}`,
		];

		if (this.display !== '') {
			descriptors.push(`font-display: ${this.display}`);
		}

		if (this.unicodeRange) {
			descriptors.push(`unicode-range: ${this.unicodeRange}`);
		}

		return `@font-face { ${descriptors.join('; ')}; }`;
	}

	private weightText(): string {
		if (this.weight.min === this.weight.max) {
			return String(this.weight.min);
		}

		return `${this.weight.min} ${this.weight.max}`;
	}

	private sourceText(src: string): string {
		const url = `url(${JSON.stringify(src)})`;

		if (this.format === null) {
			return url;
		}

		return `${url} format(${JSON.stringify(this.format)})`;
	}
}
