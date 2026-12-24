import { FontFaceSource } from './font-face-source.model';
import { UnicodeRange } from './unicode-range.model';

describe('FontFaceSource', () => {
	function rule(css: string): CSSFontFaceRule {
		const style = document.createElement('style');

		style.textContent = css;
		document.head.append(style);

		const found = style.sheet?.cssRules[0];
		style.remove();

		if (!(found instanceof CSSFontFaceRule)) {
			throw new Error('Not a font-face rule.');
		}

		return found;
	}

	it('reads a rule and resolves its file against the stylesheet', () => {
		const face = FontFaceSource.fromRule(
			rule(`@font-face {
				font-family: 'Inter';
				font-style: italic;
				font-weight: 600;
				font-display: swap;
				src: url(./media/inter-latin-600-italic.woff2) format('woff2'), url(x.woff) format('woff');
				unicode-range: U+0000-00FF;
			}`),
			'https://example.com/styles/main.css',
		);

		expect(face?.family).toBe('Inter');
		expect(face?.style).toBe('italic');
		expect(face?.weight).toEqual({ min: 600, max: 600 });
		expect(face?.display).toBe('swap');
		expect(face?.url).toBe('https://example.com/styles/media/inter-latin-600-italic.woff2');
		expect(face?.format).toBe('woff2');
		expect(face?.coversAny([0x41])).toBe(true);
		expect(face?.coversAny([0x416])).toBe(false);
	});

	it('skips rules without a family or a URL', () => {
		expect(
			FontFaceSource.fromRule(rule('@font-face { src: url(a.woff2); }'), 'http://x/'),
		).toBeNull();
		expect(
			FontFaceSource.fromRule(
				rule('@font-face { font-family: A; src: local(Arial); }'),
				'http://x/',
			),
		).toBeNull();
	});

	it('reads weights, variable weight ranges and styles', () => {
		expect(FontFaceSource.parseWeight('bold')).toEqual({ min: 700, max: 700 });
		expect(FontFaceSource.parseWeight('100 900')).toEqual({ min: 100, max: 900 });
		expect(FontFaceSource.parseWeight('')).toEqual({ min: 400, max: 400 });
		expect(FontFaceSource.parseStyle('oblique 10deg')).toBe('oblique');
		expect(FontFaceSource.parseStyle('')).toBe('normal');
		expect(FontFaceSource.unquote(' "Source Serif 4" ')).toBe('Source Serif 4');
	});

	it('matches its family whatever the case', () => {
		const face = new FontFaceSource({
			family: 'JetBrains Mono',
			style: 'normal',
			weight: { min: 400, max: 400 },
			unicodeRange: null,
			url: 'https://example.com/mono.woff2',
			format: null,
			display: '',
		});

		expect(face.isFamily('jetbrains mono')).toBe(true);
		expect(face.coversAny([0x4e00])).toBe(true);
	});

	it('writes the rule again with the file it is given', () => {
		const face = new FontFaceSource({
			family: 'Inter',
			style: 'normal',
			weight: { min: 100, max: 900 },
			unicodeRange: UnicodeRange.parse('U+0000-00FF'),
			url: 'https://example.com/inter.woff2',
			format: 'woff2',
			display: 'swap',
		});

		expect(face.toCss('data:font/woff2;base64,AA')).toBe(
			'@font-face { font-family: "Inter"; font-style: normal; font-weight: 100 900; ' +
				'src: url("data:font/woff2;base64,AA") format("woff2"); font-display: swap; ' +
				'unicode-range: U+0000-00FF; }',
		);
	});
});
