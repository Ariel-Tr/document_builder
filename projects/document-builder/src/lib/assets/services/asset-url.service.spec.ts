import { TestBed } from '@angular/core/testing';
import { provideDocumentBuilder } from '../../config/provide-document-builder';
import { TestAssetStore } from '../../testing/model/test-asset-store.model';
import { TestFile } from '../../testing/model/test-file.model';
import { AssetUrlService } from './asset-url.service';

describe('AssetUrlService', () => {
	let store: TestAssetStore;

	beforeAll(() => {
		URL.createObjectURL = (file: Blob | MediaSource): string =>
			`blob:local/${(file as File).name}`;
	});

	function service(withStore = true): AssetUrlService {
		store = new TestAssetStore();
		let assetStore: TestAssetStore | undefined;

		if (withStore) {
			assetStore = store;
		}

		TestBed.configureTestingModule({ providers: [provideDocumentBuilder({ assetStore })] });

		return TestBed.inject(AssetUrlService);
	}

	async function settle(): Promise<void> {
		await new Promise((resolve) => setTimeout(resolve));
	}

	it('asks the store for a URL once, and has it once it arrives', async () => {
		const urls = service();
		const resolve = vi.spyOn(store, 'resolveUrl');

		expect(urls.url('asset-1')).toBeNull();
		expect(urls.url('asset-1')).toBeNull();
		await settle();

		expect(urls.url('asset-1')).toBe('blob:test/asset-1');
		expect(resolve).toHaveBeenCalledTimes(1);
	});

	it('asks again after the store failed', async () => {
		const urls = service();
		const resolve = vi.spyOn(store, 'resolveUrl').mockRejectedValueOnce(new Error('offline'));

		urls.url('asset-1');
		await settle();
		urls.url('asset-1');
		await settle();

		expect(resolve).toHaveBeenCalledTimes(2);
		expect(urls.url('asset-1')).toBe('blob:test/asset-1');
	});

	it('shows an upload from a local URL without asking the store', async () => {
		const urls = service();
		const resolve = vi.spyOn(store, 'resolveUrl');

		const ref = await urls.upload(TestFile.of('png', 'logo.png', 'image/png'));

		expect(store.uploads.map((upload) => upload.name)).toEqual(['logo.png']);
		expect(urls.url(ref.id)).toBe('blob:local/logo.png');
		expect(resolve).not.toHaveBeenCalled();
	});

	it('works without a store: no URLs, and uploads fail', async () => {
		const urls = service(false);

		expect(urls.available).toBe(false);
		expect(urls.url('asset-1')).toBeNull();
		await expect(urls.upload(TestFile.of('png', 'logo.png', 'image/png'))).rejects.toThrow();
	});
});
