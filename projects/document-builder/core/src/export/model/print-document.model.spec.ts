import { IPrintDocumentInit } from '../interfaces/print-document-init.interface';
import { PrintDocument } from './print-document.model';
import { PrintPageLayout } from './print-page-layout.model';

describe('PrintDocument', () => {
	function init(overrides: Partial<IPrintDocumentInit> = {}): IPrintDocumentInit {
		return {
			title: 'Invoice',
			lang: 'en',
			dir: 'ltr',
			layout: new PrintPageLayout([{ widthMm: 210, heightMm: 297 }]),
			pageCount: 1,
			fontCss: '@font-face { font-family: "Inter"; }',
			css: '.doc-root { --doc-page: #fff; }',
			body: '<div data-print-page="doc-page-1">Page</div>',
			...overrides,
		};
	}

	it('is one HTML file with the page sizes, fonts, styles and pages', () => {
		const html = new PrintDocument(init()).toHtml();

		expect(html.startsWith('<!DOCTYPE html>')).toBe(true);
		expect(html).toContain('<html lang="en" dir="ltr">');
		expect(html).toContain('<title>Invoice</title>');
		expect(html).toContain('@page doc-page-1 { size: 210mm 297mm; margin: 0; }');
		expect(html).toContain('@font-face { font-family: "Inter"; }');
		expect(html).toContain('.doc-root { --doc-page: #fff; }');
		expect(html).toContain('<div data-print-page="doc-page-1">Page</div>');
	});

	it('always prints in light mode with its backgrounds', () => {
		const html = new PrintDocument(init()).toHtml();

		expect(html).toContain('<div class="doc-root" data-doc-theme="light" lang="en" dir="ltr">');
		expect(html).toContain('color-scheme: light');
		expect(html).toContain('print-color-adjust: exact');
	});

	it('escapes the title and language, and keeps CSS from closing its style element', () => {
		const html = new PrintDocument(
			init({
				title: '<Quote> & "Co"',
				lang: 'en"x',
				css: 'a::after { content: "</style>"; }',
			}),
		).toHtml();

		expect(html).toContain('<title>&lt;Quote&gt; &amp; &quot;Co&quot;</title>');
		expect(html).toContain('lang="en&quot;x"');
		expect(html).not.toContain('"</style>"');
	});

	it('gives the host a snapshot with the title and page count', () => {
		const snapshot = new PrintDocument(init({ pageCount: 3, dir: 'rtl' })).toSnapshot();

		expect(snapshot.title).toBe('Invoice');
		expect(snapshot.pageCount).toBe(3);
		expect(snapshot.html).toContain('dir="rtl"');
	});
});
