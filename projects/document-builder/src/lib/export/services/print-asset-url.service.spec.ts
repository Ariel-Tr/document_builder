import { TestBed } from '@angular/core/testing';
import { provideDocumentBuilder } from '../../config/provide-document-builder';
import { TestAssetStore } from '../../testing/model/test-asset-store.model';
import { PrintAssetUrlService } from './print-asset-url.service';

describe('PrintAssetUrlService', () => {
	let store: TestAssetStore;

	async function service(): Promise<PrintAssetUrlService> {
		store = new TestAssetStore();
		await store.upload(new Blob(['png'], { type: 'image/png' }), 'logo.png');
		TestBed.configureTestingModule({
			providers: [provideDocumentBuilder({ assetStore: store }), PrintAssetUrlService],
		});

		return TestBed.inject(PrintAssetUrlService);
	}

	it('reads an asset once and gives it as a data URL once settled', async () => {
		const assets = await service();
		const read = vi.spyOn(store, 'read');

		expect(assets.url('asset-1')).toBeNull();
		expect(assets.url('asset-1')).toBeNull();
		expect(await assets.settle()).toBe(true);

		expect(assets.url('asset-1')).toBe('data:image/png;base64,cG5n');
		expect(read).toHaveBeenCalledTimes(1);
		expect(await assets.settle()).toBe(false);
	});

	it('never asks the store for a browser URL', async () => {
		const assets = await service();
		const resolve = vi.spyOn(store, 'resolveUrl');

		assets.url('asset-1');
		await assets.settle();

		expect(resolve).not.toHaveBeenCalled();
	});

	it('lists assets that could not be read, and does not ask for them again', async () => {
		const assets = await service();
		const read = vi.spyOn(store, 'read');

		assets.url('missing');
		await assets.settle();
		assets.url('missing');

		expect(assets.failures).toEqual(['missing']);
		expect(await assets.settle()).toBe(false);
		expect(read).toHaveBeenCalledTimes(1);
	});

	it('refuses uploads', async () => {
		const assets = await service();

		await expect(assets.upload(new File(['x'], 'x.png'))).rejects.toThrow();
	});
});
