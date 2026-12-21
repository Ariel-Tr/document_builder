import { ElementPlacement } from './element-placement.model';
import { PageGeometry } from './page-geometry.model';

const A4 = new PageGeometry(210, 297);
const RECT = { x: 0, y: 0, width: 40, height: 10 };

describe('ElementPlacement.dropped', () => {
	it('centres the element on the drop point', () => {
		expect(ElementPlacement.dropped(RECT, { x: 100, y: 50 }, A4, null)).toEqual({
			x: 80,
			y: 45,
			width: 40,
			height: 10,
		});
	});

	it('snaps the edges to the grid when snapping is on', () => {
		const placed = ElementPlacement.dropped(RECT, { x: 101, y: 51 }, A4, 5);

		expect(placed.x % 5).toBeCloseTo(0);
		expect(placed.y % 5).toBeCloseTo(0);
	});

	it('keeps the element on the page', () => {
		expect(ElementPlacement.dropped(RECT, { x: 1, y: 296 }, A4, null)).toEqual({
			x: 0,
			y: 287,
			width: 40,
			height: 10,
		});
	});
});
