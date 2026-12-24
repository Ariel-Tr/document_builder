import { PrintStyleCollector } from './print-style-collector.model';

describe('PrintStyleCollector', () => {
	afterEach(() => {
		document.head.querySelectorAll('style').forEach((style) => style.remove());
		document.body.replaceChildren();
	});

	function addStyles(css: string): void {
		const style = document.createElement('style');

		style.textContent = css;
		document.head.append(style);
	}

	function drawn(html: string): Element {
		const root = document.createElement('div');

		root.innerHTML = html;
		document.body.append(root);

		return root;
	}

	it('keeps the plugin root rules and the drawn components, and drops host styles', () => {
		addStyles(`
			body { margin: 4rem; }
			.doc-root { --doc-page: #fff; }
			.doc-root p { margin: 0; }
			.frame[_ngcontent-ng-c1] { position: absolute; }
			[_nghost-ng-c2] { display: block; }
			.designer[_ngcontent-ng-c9] { color: red; }
		`);
		const root = drawn(
			'<doc-print-page _nghost-ng-c2><div class="frame" _ngcontent-ng-c1></div></doc-print-page>',
		);

		const { css } = new PrintStyleCollector(document).collect(root);

		expect(css).toContain('--doc-page: #fff');
		expect(css).toContain('.doc-root p');
		expect(css).toContain('.frame[_ngcontent-ng-c1]');
		expect(css).toContain('[_nghost-ng-c2]');
		expect(css).not.toContain('body');
		expect(css).not.toContain('_ngcontent-ng-c9');
	});

	it('keeps media blocks that hold rules it keeps, with their condition', () => {
		addStyles(`
			@media (min-width: 40rem) { .doc-root { gap: 1rem; } }
			@media print { .host { display: none; } }
		`);

		const { css } = new PrintStyleCollector(document).collect(drawn('<p></p>'));

		expect(css).toMatch(/@media \(min-width: 40rem\) \{\s*\.doc-root \{ gap: 1rem; \}\s*\}/);
		expect(css).not.toContain('@media print');
	});

	it('reads every font-face rule against the page address', () => {
		addStyles(
			`@font-face { font-family: Inter; font-weight: 700; src: url(/media/inter-700.woff2) format('woff2'); }`,
		);

		const { fontFaces, css } = new PrintStyleCollector(document).collect(drawn('<p></p>'));

		expect(fontFaces.map((face) => [face.family, face.weight.min])).toEqual([['Inter', 700]]);
		expect(fontFaces[0].url).toBe(new URL('/media/inter-700.woff2', document.baseURI).href);
		expect(css).not.toContain('@font-face');
	});
});
