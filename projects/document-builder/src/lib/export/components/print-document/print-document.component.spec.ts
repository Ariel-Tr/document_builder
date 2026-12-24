import { DocumentPage, DocumentTemplate, PrintPageLayout } from 'document-builder/core';
import { FillerTestBed } from '../../../testing/model/filler-test-bed.model';
import { PrintDocumentComponent } from './print-document.component';

describe('PrintDocumentComponent', () => {
	async function render(): Promise<HTMLElement> {
		const bed = FillerTestBed.create();

		await bed.saveTemplate([], {
			pages: [
				new DocumentPage({ id: 'p-1' }),
				new DocumentPage({ id: 'p-2', orientation: 'landscape' }),
			],
		});
		await bed.open();

		const template = bed.session.template() as DocumentTemplate;
		const fixture = await bed.render(PrintDocumentComponent, {
			template,
			document: bed.document,
			context: bed.session.context(),
			layout: new PrintPageLayout(template.pages.map((page) => page.dimensions)),
		});

		return fixture.nativeElement;
	}

	it('draws every page on paper of its own size', async () => {
		const host = await render();
		const pages = [...host.querySelectorAll('[data-print-page]')];

		expect(pages.map((page) => page.getAttribute('data-print-page'))).toEqual([
			'doc-page-1',
			'doc-page-2',
		]);
	});

	it('draws in a light-mode plugin root', async () => {
		const host = await render();
		const root = host.querySelector('.doc-root');

		expect(root?.getAttribute('data-doc-theme')).toBe('light');
		expect(root?.getAttribute('lang')).toBe('en');
		expect(root?.getAttribute('dir')).toBe('ltr');
	});

	it('stays out of reach of the keyboard and screen readers', async () => {
		const host = await render();

		expect(host.hasAttribute('inert')).toBe(true);
		expect(host.getAttribute('aria-hidden')).toBe('true');
	});
});
