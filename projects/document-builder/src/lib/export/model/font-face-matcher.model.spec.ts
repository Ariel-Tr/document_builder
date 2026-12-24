import { FontStyleKind } from '../types/font-style-kind.type';
import { FontFaceMatcher } from './font-face-matcher.model';
import { FontFaceSource } from './font-face-source.model';
import { FontUsage } from './font-usage.model';
import { UnicodeRange } from './unicode-range.model';

describe('FontFaceMatcher', () => {
	const LATIN = 'U+0000-00FF';
	const CYRILLIC = 'U+0400-045F';

	function face(init: {
		family?: string;
		style?: FontStyleKind;
		weight?: number;
		range?: string;
	}): FontFaceSource {
		const weight = init.weight ?? 400;

		return new FontFaceSource({
			family: init.family ?? 'Inter',
			style: init.style ?? 'normal',
			weight: { min: weight, max: weight },
			unicodeRange: UnicodeRange.parse(init.range ?? LATIN),
			url: `https://fonts.test/${init.family ?? 'inter'}-${weight}-${init.style ?? 'normal'}-${init.range ?? LATIN}`,
			format: 'woff2',
			display: 'swap',
		});
	}

	function usage(
		families: string[],
		weight: number,
		style: 'normal' | 'italic',
		text: string,
	): FontUsage {
		const result = new FontUsage();

		result.add({ families, weight, style }, text);

		return result;
	}

	it('takes only the files of the used face whose characters appear', () => {
		const latin = face({ weight: 400 });
		const cyrillic = face({ weight: 400, range: CYRILLIC });
		const bold = face({ weight: 700 });
		const matcher = new FontFaceMatcher([latin, cyrillic, bold]);

		expect(matcher.select(usage(['Inter', 'sans-serif'], 400, 'normal', 'Hello'))).toEqual([
			latin,
		]);
		expect(matcher.select(usage(['Inter'], 400, 'normal', 'Жук ok'))).toEqual([
			latin,
			cyrillic,
		]);
	});

	it('uses the first family in the stack that has font files', () => {
		const serif = face({ family: 'Source Serif 4' });
		const matcher = new FontFaceMatcher([face({}), serif]);

		expect(
			matcher.select(usage(['Missing', 'source serif 4', 'Inter'], 400, 'normal', 'a')),
		).toEqual([serif]);
		expect(matcher.select(usage(['Arial', 'sans-serif'], 400, 'normal', 'a'))).toEqual([]);
	});

	it('falls back to the nearest style', () => {
		const upright = face({ style: 'normal' });
		const matcher = new FontFaceMatcher([upright]);

		expect(matcher.select(usage(['Inter'], 400, 'italic', 'a'))).toEqual([upright]);
	});

	it('picks weights the way browsers do', () => {
		const weights = [300, 400, 600, 700].map((weight) => ({ min: weight, max: weight }));

		expect(FontFaceMatcher.nearestWeight(500, weights)).toEqual({ min: 400, max: 400 });
		expect(FontFaceMatcher.nearestWeight(450, [{ min: 500, max: 500 }, ...weights])).toEqual({
			min: 500,
			max: 500,
		});
		expect(FontFaceMatcher.nearestWeight(200, weights)).toEqual({ min: 300, max: 300 });
		expect(FontFaceMatcher.nearestWeight(800, weights)).toEqual({ min: 700, max: 700 });
		expect(FontFaceMatcher.nearestWeight(650, weights)).toEqual({ min: 700, max: 700 });
		expect(FontFaceMatcher.nearestWeight(350, weights)).toEqual({ min: 300, max: 300 });
		expect(FontFaceMatcher.nearestWeight(550, [{ min: 100, max: 900 }])).toEqual({
			min: 100,
			max: 900,
		});
		expect(FontFaceMatcher.nearestWeight(400, [])).toBeNull();
	});
});
