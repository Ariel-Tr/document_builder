import { PrintPageLayout } from './print-page-layout.model';

describe('PrintPageLayout', () => {
	const a4 = { widthMm: 210, heightMm: 297 };
	const a4Landscape = { widthMm: 297, heightMm: 210 };

	it('names each page size once, in page order', () => {
		const layout = new PrintPageLayout([a4, a4Landscape, { widthMm: 210.001, heightMm: 297 }]);

		expect(layout.sizeCount).toBe(2);
		expect(layout.nameOf(a4)).toBe('doc-page-1');
		expect(layout.nameOf(a4Landscape)).toBe('doc-page-2');
	});

	it('writes a margin-free @page per size and ties page elements to it', () => {
		const css = new PrintPageLayout([a4, a4Landscape]).css();

		expect(css).toContain('@page doc-page-1 { size: 210mm 297mm; margin: 0; }');
		expect(css).toContain('[data-print-page="doc-page-1"] { page: doc-page-1; }');
		expect(css).toContain('@page doc-page-2 { size: 297mm 210mm; margin: 0; }');
	});

	it('adds a size it was not given', () => {
		const layout = new PrintPageLayout([a4]);

		expect(layout.nameOf({ widthMm: 215.9, heightMm: 279.4 })).toBe('doc-page-2');
		expect(layout.css()).toContain('size: 215.9mm 279.4mm');
	});
});
