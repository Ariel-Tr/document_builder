import { FontFaceSource } from './font-face-source.model';
import { FontInliner } from './font-inliner.model';

describe('FontInliner', () => {
	function face(url: string): FontFaceSource {
		return new FontFaceSource({
			family: 'Inter',
			style: 'normal',
			weight: { min: 400, max: 400 },
			unicodeRange: null,
			url,
			format: 'woff2',
			display: '',
		});
	}

	it('inlines font files, typed by their format when the server sends a generic type', async () => {
		const inliner = new FontInliner(
			async () =>
				new Response(new Uint8Array([1, 2, 3]), {
					headers: { 'content-type': 'application/octet-stream' },
				}),
		);

		const css = await inliner.inline([face('https://app.test/media/inter-latin-400.woff2')]);

		expect(css).toBe(
			'@font-face { font-family: "Inter"; font-style: normal; font-weight: 400; ' +
				'src: url("data:font/woff2;base64,AQID") format("woff2"); }',
		);
	});

	it('keeps the absolute URL of a font file it can not fetch', async () => {
		const inliner = new FontInliner(async () => {
			throw new TypeError('offline');
		});

		const css = await inliner.inline([face('https://app.test/media/inter.woff2')]);

		expect(css).toContain('src: url("https://app.test/media/inter.woff2") format("woff2")');
	});

	it('writes one rule per file, in order', async () => {
		const inliner = new FontInliner(
			async () => new Response('x', { headers: { 'content-type': 'font/woff2' } }),
		);

		const css = await inliner.inline([
			face('https://app.test/a.woff2'),
			face('https://app.test/b.woff2'),
		]);

		expect(css.split('\n')).toHaveLength(2);
	});
});
