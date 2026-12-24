import { ICodePointRange } from '../interfaces/code-point-range.interface';

/**
 * A `unicode-range` descriptor: the characters one font file covers. Font packages
 * split a font into files per script (Latin, Cyrillic, Greek, …), so only the files for
 * characters on the pages go into the print HTML.
 */
export class UnicodeRange {
	private static readonly TOKEN = /^u\+([0-9a-f?]{1,6})(?:-([0-9a-f]{1,6}))?$/i;

	private readonly ranges: readonly ICodePointRange[];
	private readonly source: string;

	private constructor(ranges: readonly ICodePointRange[], source: string) {
		this.ranges = ranges;
		this.source = source;
	}

	/** Reads a descriptor such as `U+0000-00FF, U+0131, U+4??`. `null` when empty or invalid. */
	static parse(value: string): UnicodeRange | null {
		const tokens = value
			.split(',')
			.map((token) => token.trim())
			.filter((token) => token !== '');
		const ranges: ICodePointRange[] = [];

		for (const token of tokens) {
			const range = UnicodeRange.parseToken(token);

			if (!range) {
				return null;
			}

			ranges.push(range);
		}

		if (ranges.length === 0) {
			return null;
		}

		return new UnicodeRange(ranges, tokens.join(', '));
	}

	covers(codePoint: number): boolean {
		return this.ranges.some((range) => codePoint >= range.start && codePoint <= range.end);
	}

	coversAny(codePoints: Iterable<number>): boolean {
		for (const codePoint of codePoints) {
			if (this.covers(codePoint)) {
				return true;
			}
		}

		return false;
	}

	toString(): string {
		return this.source;
	}

	private static parseToken(token: string): ICodePointRange | null {
		const match = UnicodeRange.TOKEN.exec(token);

		if (!match) {
			return null;
		}

		const [, first, last] = match;

		// `U+4??` is a wildcard range: U+400 to U+4FF.
		if (first.includes('?')) {
			if (last !== undefined) {
				return null;
			}

			return {
				start: parseInt(first.replaceAll('?', '0'), 16),
				end: parseInt(first.replaceAll('?', 'f'), 16),
			};
		}

		const start = parseInt(first, 16);
		const end = parseInt(last ?? first, 16);

		if (end < start) {
			return null;
		}

		return { start, end };
	}
}
