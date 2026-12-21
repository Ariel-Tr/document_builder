import { IPageRasterizer, IRasterizedPage } from 'document-builder/core';
import { IDocumentBuilderConfig } from '../../config/interfaces/document-builder-config.interface';
import { DesignerTestBed } from '../../testing/model/designer-test-bed.model';
import { TestAssetStore } from '../../testing/model/test-asset-store.model';
import { TestFile } from '../../testing/model/test-file.model';

/** Pixel sizes the stubbed `createImageBitmap` reports, by file name. */
const IMAGE_SIZES: Record<string, { width: number; height: number }> = {
	'a4.png': { width: 1240, height: 1754 },
	'wide.jpg': { width: 600, height: 300 },
};

class TestRasterizer implements IPageRasterizer {
	async rasterize(): Promise<readonly IRasterizedPage[]> {
		const image = TestFile.of('png', 'page.png', 'image/png');

		return [
			{ image, widthMm: 100, heightMm: 150 },
			{ image, widthMm: 100, heightMm: 150 },
		];
	}
}

describe('PageImportService', () => {
	let assets: TestAssetStore;

	beforeAll(() => {
		vi.stubGlobal('createImageBitmap', async (file: File) => ({
			...(IMAGE_SIZES[file.name] ?? { width: 100, height: 100 }),
			close: (): void => undefined,
		}));
		URL.createObjectURL = (): string => 'blob:test';
	});

	afterAll(() => {
		vi.unstubAllGlobals();
	});

	async function create(config: IDocumentBuilderConfig = {}): Promise<DesignerTestBed> {
		assets = new TestAssetStore();

		return DesignerTestBed.create({ config: { assetStore: assets, ...config } });
	}

	it('imports an A4-shaped image as an A4 page after the given page, in one undo step', async () => {
		const bed = await create();
		bed.actions.addPage();
		const first = bed.page(0).id;
		const before = bed.snapshot();

		await bed.pageImport.import([TestFile.of('png', 'a4.png', 'image/png')], first);

		const page = bed.page(1);

		expect(bed.template.pages).toHaveLength(3);
		expect(page.format).toBe('a4');
		expect(page.orientation).toBe('portrait');
		expect(page.backgroundAssetId).toBe(assets.uploads[0].id);
		expect(bed.selection.activePageId()).toBe(page.id);

		bed.editor.undo();
		expect(bed.snapshot()).toBe(before);
	});

	it('gives an image of other proportions a page of its own shape', async () => {
		const bed = await create();

		await bed.pageImport.import([TestFile.of('jpeg', 'wide.jpg', 'image/jpeg')], null);

		expect(bed.page(1).dimensions).toEqual({ widthMm: 210, heightMm: 105 });
	});

	it('refuses wrong formats and large files, naming them, and imports the rest', async () => {
		const bed = await create({ uploads: { maxSizeMb: 1 } });

		await bed.pageImport.import(
			[
				TestFile.of('gif', 'logo.gif', 'image/gif'),
				TestFile.of('png', 'huge.png', 'image/png', 1024 * 1024 + 1),
				TestFile.of('png', 'a4.png', 'image/png'),
			],
			null,
		);

		expect(bed.template.pages).toHaveLength(2);
		expect(bed.pageImport.rejected()).toEqual([
			'Not a PNG or JPG file: logo.gif.',
			'Larger than 1 MB: huge.png.',
		]);
		expect(assets.uploads.map((upload) => upload.name)).toEqual(['a4.png']);
	});

	it('refuses PDF files without a rasterizer', async () => {
		const bed = await create();

		await bed.pageImport.import([TestFile.of('pdf', 'scan.pdf', 'application/pdf')], null);

		expect(bed.pageImport.acceptsPdf).toBe(false);
		expect(bed.pageImport.accept).not.toContain('pdf');
		expect(bed.template.pages).toHaveLength(1);
		expect(bed.pageImport.rejected()).toEqual(['Not a PNG or JPG file: scan.pdf.']);
	});

	it('imports each PDF page at the size the rasterizer reports', async () => {
		const bed = await create({ pageRasterizer: new TestRasterizer() });

		await bed.pageImport.import([TestFile.of('pdf', 'scan.pdf', 'application/pdf')], null);

		expect(bed.pageImport.accept).toContain('application/pdf');
		expect(bed.template.pages.slice(1).map((page) => page.dimensions)).toEqual([
			{ widthMm: 100, heightMm: 150 },
			{ widthMm: 100, heightMm: 150 },
		]);
		expect(assets.uploads.map((upload) => upload.name)).toEqual(['scan-1.png', 'scan-2.png']);
	});

	it('stops at the page limit and says so', async () => {
		const bed = await create({ pageLimit: 2 });
		const files = [
			TestFile.of('png', 'a4.png', 'image/png'),
			TestFile.of('png', 'a4.png', 'image/png'),
		];

		await bed.pageImport.import(files, null);

		expect(bed.template.pages).toHaveLength(2);
		expect(bed.pageImport.error()).toBe('designer.import.limit');
	});

	it('does nothing without an asset store', async () => {
		const bed = await DesignerTestBed.create();

		await bed.pageImport.import([TestFile.of('png', 'a4.png', 'image/png')], null);

		expect(bed.pageImport.available).toBe(false);
		expect(bed.template.pages).toHaveLength(1);
	});
});
