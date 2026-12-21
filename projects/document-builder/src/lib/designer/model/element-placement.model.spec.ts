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

describe('ElementPlacement.stacked', () => {
	const size = { x: 21, y: 30, width: 84, height: 18 };

	it('starts at the top and left margins on an empty page', () => {
		expect(ElementPlacement.stacked(size, [], A4, 15, 3)).toEqual({
			x: 15,
			y: 15,
			width: 84,
			height: 18,
		});
	});

	it('goes below the lowest element, at the left margin', () => {
		const others = [
			{ x: 100, y: 20, width: 50, height: 10 },
			{ x: 40, y: 40, width: 30, height: 20 },
		];

		expect(ElementPlacement.stacked(size, others, A4, 15, 3)).toMatchObject({ x: 15, y: 63 });
	});

	it('stays below the top margin under an element near the top edge', () => {
		const others = [{ x: 0, y: 0, width: 10, height: 5 }];

		expect(ElementPlacement.stacked(size, others, A4, 15, 3)?.y).toBe(15);
	});

	it('is no wider than the space between the margins', () => {
		expect(ElementPlacement.stacked({ ...size, width: 300 }, [], A4, 15, 3)?.width).toBe(180);
	});

	it("is null when it doesn't fit above the bottom margin", () => {
		const others = [{ x: 15, y: 250, width: 50, height: 20 }];

		expect(ElementPlacement.stacked(size, others, A4, 15, 3)).toBeNull();
		expect(ElementPlacement.stacked({ ...size, height: 268 }, [], A4, 15, 3)).toBeNull();
	});
});
