import { ImageElement } from 'document-builder/core';
import { FillerTestBed } from '../../testing/model/filler-test-bed.model';
import { TestFile } from '../../testing/model/test-file.model';

describe('FillerImageService', () => {
	async function setup(
		options: Parameters<typeof FillerTestBed.create>[0] = {},
	): Promise<{ bed: FillerTestBed; image: ImageElement }> {
		const bed = FillerTestBed.create(options);

		await bed.saveTemplate([
			bed.element('image', { id: 'photo', props: { source: 'filler', maxSizeKb: 500 } }),
		]);
		await bed.open();

		const image = bed.find('photo');

		if (!(image instanceof ImageElement)) {
			throw new Error('Expected an image.');
		}

		return { bed, image };
	}

	it("takes the element's own limit when it is lower than the host's", async () => {
		const { bed, image } = await setup({ config: { uploads: { maxSizeMb: 1 } } });

		expect(bed.images.maxBytes(image)).toBe(500 * 1024);
	});

	it("never goes above the host's limit", async () => {
		const { bed, image } = await setup({ config: { uploads: { maxSizeMb: 0.25 } } });

		expect(bed.images.maxBytes(image)).toBe(0.25 * 1024 * 1024);
	});

	it("stores a checked image as the filler's input", async () => {
		const { bed, image } = await setup();

		const messages = await bed.images.add(image, TestFile.of('png', 'me.png', 'image/png'));

		expect(messages).toEqual([]);
		expect(bed.assets.uploads.map((upload) => upload.name)).toEqual(['me.png']);
		expect(bed.session.input('photo')).toEqual({ kind: 'image', assetId: 'asset-1' });
	});

	it('refuses a file over the limit, naming the limit', async () => {
		const { bed, image } = await setup();
		const big = TestFile.of('png', 'big.png', 'image/png', 500 * 1024 + 1);

		expect(await bed.images.add(image, big)).toEqual(['Larger than 500 KB: big.png.']);
		expect(bed.session.input('photo')).toBeNull();
	});

	it('refuses a file that is not a PNG, JPG or WebP image', async () => {
		const { bed, image } = await setup();
		const pdf = TestFile.of('pdf', 'scan.pdf', 'application/pdf');

		expect(await bed.images.add(image, pdf)).toEqual([
			'Not a PNG, JPG or WebP file: scan.pdf.',
		]);
	});

	it('reports a failed upload', async () => {
		const { bed, image } = await setup();

		vi.spyOn(bed.assets, 'upload').mockRejectedValue(new Error('offline'));

		expect(await bed.images.add(image, TestFile.of('png', 'me.png', 'image/png'))).toEqual([
			"The image couldn't be uploaded.",
		]);
	});

	it('removes the image', async () => {
		const { bed, image } = await setup();

		await bed.images.add(image, TestFile.of('png', 'me.png', 'image/png'));
		bed.images.remove(image);

		expect(bed.session.input('photo')).toBeNull();
	});

	it("can't store images without an asset store", async () => {
		const { bed } = await setup({ config: { assetStore: undefined } });

		expect(bed.images.canStore).toBe(false);
	});
});
