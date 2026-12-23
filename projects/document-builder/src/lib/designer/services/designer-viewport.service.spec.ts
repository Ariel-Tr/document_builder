import { DESIGNER_DEFAULTS } from '../data/designer-defaults.data';
import { DesignerTestBed } from '../../testing/model/designer-test-bed.model';
import { DesignerViewportService } from './designer-viewport.service';

describe('DesignerViewportService', () => {
	let bed: DesignerTestBed;
	const pad = DesignerViewportService.PADDING_PX * 2;
	const pxPerMm = DESIGNER_DEFAULTS.pxPerMm;

	beforeEach(async () => {
		bed = await DesignerTestBed.create();
	});

	it('shows the grid only while snapping is on', () => {
		expect(bed.viewport.grid()).toBeNull();

		bed.viewport.snap.set(true);

		expect(bed.viewport.grid()).toBe(5);
	});

	it('fits the widest page to the canvas width', () => {
		bed.viewport.area.set({ width: 210 * pxPerMm + pad, height: 400 });

		expect(bed.viewport.scale()).toBeCloseTo(1);
		expect(bed.viewport.percent()).toBe(100);
	});

	it('fits the whole page with fit page', () => {
		bed.viewport.zoom.set('fit-page');
		bed.viewport.area.set({ width: 2000, height: 297 * pxPerMm * 0.5 + pad });

		expect(bed.viewport.scale()).toBeCloseTo(0.5);
	});

	it('uses a fixed zoom level as given', () => {
		bed.viewport.zoom.set(150);

		expect(bed.viewport.scale()).toBe(1.5);
	});

	it('draws pages at their real size until the canvas is measured', () => {
		expect(bed.viewport.scale()).toBe(1);
	});

	it('zooms in and out through the zoom levels, stopping at the ends', () => {
		bed.viewport.zoom.set(100);
		bed.viewport.zoomIn();
		expect(bed.viewport.zoom()).toBe(125);

		bed.viewport.zoom.set(200);
		bed.viewport.zoomIn();
		expect(bed.viewport.zoom()).toBe(200);

		bed.viewport.zoom.set(60);
		bed.viewport.zoomOut();
		expect(bed.viewport.zoom()).toBe(50);

		bed.viewport.zoomOut();
		expect(bed.viewport.zoom()).toBe(50);
	});
});
