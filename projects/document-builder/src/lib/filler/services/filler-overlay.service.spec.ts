import { FillerTestBed } from '../../testing/model/filler-test-bed.model';

describe('FillerOverlayService', () => {
	it('starts with nothing open above the pages', async () => {
		const bed = FillerTestBed.create();

		await bed.saveTemplate([]);
		await bed.open();

		expect(bed.overlay.signing()).toBeNull();
		expect(bed.overlay.sheet()).toBeNull();
		expect(bed.overlay.notices()).toEqual([]);
		expect(bed.overlay.adjusting()).toBeNull();
	});
});
