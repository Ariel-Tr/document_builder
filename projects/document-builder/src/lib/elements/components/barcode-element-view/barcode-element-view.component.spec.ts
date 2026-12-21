import { TestBed } from '@angular/core/testing';
import { provideDocumentBuilder } from '../../../config/provide-document-builder';
import { ElementViewHarness } from '../../../testing/model/element-view-harness.model';

describe('BarcodeElementViewComponent', () => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers: [provideDocumentBuilder()] });
	});

	it('draws a QR code for fixed content', async () => {
		const view = await ElementViewHarness.render('barcode', {
			init: { props: { value: 'https://example.com' } },
		});

		expect(view.host.querySelector('svg path')?.getAttribute('d')).not.toBe('');
		expect(view.host.querySelector('.caption')).toBeNull();
	});

	it('draws a Code 128 barcode from the data, with its text under it', async () => {
		const view = await ElementViewHarness.render('barcode', {
			init: { props: { format: 'code128', source: 'data', path: 'order' } },
			data: { order: 'A-1001' },
		});

		expect(view.host.querySelector('svg')).not.toBeNull();
		expect(view.host.querySelector('.caption')?.textContent).toBe('A-1001');

		await view.props({ showText: false });

		expect(view.host.querySelector('.caption')).toBeNull();
	});

	it('says why nothing is drawn in the designer: no content, or content it cannot encode', async () => {
		const view = await ElementViewHarness.render('barcode');

		expect(view.text).toBe('Add content to show the code');

		await view.props({ format: 'code128', value: 'é€' });

		expect(view.host.querySelector('svg')).toBeNull();
		expect(view.host.querySelector('.note')).not.toBeNull();
	});
});
