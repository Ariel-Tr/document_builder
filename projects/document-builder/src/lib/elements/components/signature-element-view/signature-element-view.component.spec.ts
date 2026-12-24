import { TestBed } from '@angular/core/testing';
import { provideDocumentBuilder } from '../../../config/provide-document-builder';
import { ElementViewHarness } from '../../../testing/model/element-view-harness.model';
import { TestAssetStore } from '../../../testing/model/test-asset-store.model';

describe('SignatureElementViewComponent', () => {
	beforeEach(() => {
		TestBed.configureTestingModule({
			providers: [provideDocumentBuilder({ assetStore: new TestAssetStore() })],
		});
	});

	it('labels the line with the signer role, or the element name', async () => {
		const view = await ElementViewHarness.render('signature');

		expect(view.text).toBe('Signature');

		await view.props({ role: 'Client' });

		expect(view.text).toBe('Client');
	});

	it('shows where the signing date goes in the designer when it is stamped', async () => {
		const view = await ElementViewHarness.render('signature', {
			init: { props: { stampDate: true } },
		});

		expect(view.text).toContain('Signing date');
	});

	it('shows the signature and its date once signed', async () => {
		const view = await ElementViewHarness.render('signature', {
			init: { props: { stampDate: true } },
			mode: 'fill',
			value: { kind: 'signature', assetId: 'asset-1', signedAt: '2026-12-21T10:00:00Z' },
		});
		await new Promise((resolve) => setTimeout(resolve));
		await view.fixture.whenStable();

		expect(view.host.querySelector('img')?.getAttribute('src')).toBe('blob:test/asset-1');
		expect(view.host.querySelector('img')?.getAttribute('alt')).toBe('Signed');
		expect(view.text).toContain('2026');
	});
});
