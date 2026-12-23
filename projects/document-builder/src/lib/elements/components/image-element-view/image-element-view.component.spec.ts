import { TestBed } from '@angular/core/testing';
import { provideDocumentBuilder } from '../../../config/provide-document-builder';
import { ElementViewHarness } from '../../../testing/model/element-view-harness.model';
import { TestAssetStore } from '../../../testing/model/test-asset-store.model';

describe('ImageElementViewComponent', () => {
	beforeEach(() => {
		TestBed.configureTestingModule({
			providers: [provideDocumentBuilder({ assetStore: new TestAssetStore() })],
		});
	});

	async function image(view: ElementViewHarness): Promise<HTMLImageElement | null> {
		// Asset URLs arrive from the store asynchronously.
		await new Promise((resolve) => setTimeout(resolve));
		await view.fixture.whenStable();

		return view.host.querySelector('img');
	}

	it('shows a stored image through the asset store', async () => {
		const view = await ElementViewHarness.render('image', {
			init: { props: { source: 'static', assetId: 'asset-1' } },
		});

		expect((await image(view))?.getAttribute('src')).toBe('blob:test/asset-1');
	});

	it('shows an image URL from the data', async () => {
		const view = await ElementViewHarness.render('image', {
			init: { props: { source: 'data', path: 'logo' } },
			data: { logo: 'https://example.com/logo.png' },
		});

		expect((await image(view))?.getAttribute('src')).toBe('https://example.com/logo.png');
	});

	it("shows the filler's upload", async () => {
		const view = await ElementViewHarness.render('image', {
			init: { props: { source: 'filler' } },
			mode: 'fill',
			value: { kind: 'image', assetId: 'asset-2' },
		});

		expect((await image(view))?.getAttribute('src')).toBe('blob:test/asset-2');
	});

	it('explains an empty image in the designer only', async () => {
		const view = await ElementViewHarness.render('image');

		expect(view.host.querySelector('.empty')).not.toBeNull();

		await view.mode('fill');

		expect(view.host.querySelector('.empty')).toBeNull();
	});

	it('fits the image as its props say, and draws its border', async () => {
		const view = await ElementViewHarness.render('image', {
			init: { props: { assetId: 'asset-1', fit: 'stretch', borderWidth: 1 } },
		});

		expect((await image(view))?.style.objectFit).toBe('fill');
		expect(view.style('.frame').border).toContain('1pt solid');
	});
});
