import { TestBed } from '@angular/core/testing';
import { DocumentTemplate, PrintPageLayout } from 'document-builder/core';
import { FillerTestBed } from '../../testing/model/filler-test-bed.model';
import { ExportError } from '../model/export-error.model';
import { PrintRendererService } from './print-renderer.service';

describe('PrintRendererService', () => {
	let bed: FillerTestBed;

	async function open(assetId: string): Promise<void> {
		bed = FillerTestBed.create();
		await bed.assets.upload(new Blob(['png'], { type: 'image/png' }), 'logo.png');
		await bed.saveTemplate([
			bed.element('text', { id: 'title', props: { text: 'Lease' } }),
			bed.element('image', { id: 'logo', props: { source: 'static', assetId } }),
		]);
		await bed.open();
	}

	function render(): ReturnType<PrintRendererService['render']> {
		const template = bed.session.template() as DocumentTemplate;

		return TestBed.inject(PrintRendererService).render({
			template,
			document: bed.document,
			context: bed.session.context(),
			layout: new PrintPageLayout(template.pages.map((page) => page.dimensions)),
		});
	}

	it('hands back a detached copy of the pages, with assets as data URLs', async () => {
		await open('asset-1');

		const printed = await render();

		expect(printed.root.isConnected).toBe(false);
		expect(printed.root.querySelectorAll('[data-print-page]').length).toBe(1);
		expect(printed.root.textContent).toContain('Lease');
		expect(printed.root.querySelector('img')?.getAttribute('src')).toBe(
			'data:image/png;base64,cG5n',
		);
	});

	it('leaves nothing behind in the host page', async () => {
		await open('asset-1');

		await render();

		expect(document.querySelector('doc-print-document, [data-print-page]')).toBeNull();
	});

	it('copies no comment anchors', async () => {
		await open('asset-1');

		const printed = await render();
		const walker = document.createTreeWalker(printed.root, NodeFilter.SHOW_COMMENT);

		expect(walker.nextNode()).toBeNull();
	});

	it('says which fonts the text uses', async () => {
		await open('asset-1');

		const printed = await render();

		expect(printed.fonts.codePoints.has('L'.codePointAt(0) ?? 0)).toBe(true);
		expect(printed.fonts.requests.length).toBeGreaterThan(0);
	});

	it('stops when an asset can not be read', async () => {
		await open('missing');

		await expect(render()).rejects.toEqual(new ExportError('export.error.asset'));
		expect(document.querySelector('[data-print-page]')).toBeNull();
	});
});
