import { MediaQueryStub } from '../../testing/model/media-query-stub.model';
import { FillerTestBed } from '../../testing/model/filler-test-bed.model';

describe('FillerViewportService', () => {
	const phone = '(width < 640px)';

	afterEach(() => {
		MediaQueryStub.uninstall();
	});

	async function setup(): Promise<FillerTestBed> {
		const bed = FillerTestBed.create();

		await bed.saveTemplate([]);
		await bed.open();

		return bed;
	}

	it('fits the page width by default', async () => {
		const bed = await setup();

		// An A4 page is 210 mm wide, about 794 px at 100%; 24 px padding on each side.
		bed.viewport.area.set({ width: 794 + 48, height: 600 });

		expect(bed.viewport.zoom()).toBe('fit-width');
		expect(bed.viewport.percent()).toBe(100);
	});

	it('zooms in and out through the fixed levels', async () => {
		const bed = await setup();

		bed.viewport.zoom.set(100);
		bed.viewport.zoomIn();
		expect(bed.viewport.zoom()).toBe(125);

		bed.viewport.zoomOut();
		bed.viewport.zoomOut();
		expect(bed.viewport.zoom()).toBe(75);
	});

	it('keeps a pinched zoom between the lowest and highest level', async () => {
		const bed = await setup();

		bed.viewport.setPercent(137.4);
		expect(bed.viewport.zoom()).toBe(137);

		bed.viewport.setPercent(400);
		expect(bed.viewport.zoom()).toBe(200);

		bed.viewport.setPercent(10);
		expect(bed.viewport.zoom()).toBe(50);
	});

	it('follows whether the screen is phone-sized', async () => {
		const media = MediaQueryStub.install({ [phone]: true });
		const bed = await setup();

		expect(bed.viewport.compact()).toBe(true);

		media.set(phone, false);

		expect(bed.viewport.compact()).toBe(false);
	});

	it('is not compact where the browser has no media queries', async () => {
		const bed = await setup();

		expect(bed.viewport.compact()).toBe(false);
	});
});
