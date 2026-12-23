import { PageGeometry } from './page-geometry.model';
import { SnapEngine } from './snap-engine.model';

const page = new PageGeometry(200, 100);

describe('SnapEngine', () => {
	const others = [{ x: 50, y: 40, width: 20, height: 10 }];

	it('snaps the closest edge or centre to a target within the threshold', () => {
		const snap = SnapEngine.forPage(page, others, 2, null);
		const result = snap.snapRect({ x: 48.5, y: 70, width: 10, height: 10 });

		expect(result.dx).toBeCloseTo(1.5);
		expect(result.dy).toBe(0);
		expect(result.guides).toEqual([{ axis: 'x', position: 50 }]);
	});

	it('falls back to the grid when no target is near, and does nothing without a grid', () => {
		const withGrid = SnapEngine.forPage(page, [], 1, 5);
		const withoutGrid = SnapEngine.forPage(page, [], 1, null);

		expect(withGrid.snapRect({ x: 22, y: 33, width: 4, height: 4 })).toMatchObject({
			dx: -2,
			dy: 2,
			guides: [],
		});
		expect(withoutGrid.snapRect({ x: 22, y: 33, width: 4, height: 4 })).toMatchObject({
			dx: 0,
			dy: 0,
		});
	});

	it('snaps a single edge for resizing', () => {
		const snap = SnapEngine.forPage(page, others, 2, null);

		expect(snap.snapEdge('x', 69)).toEqual({ value: 70, guide: { axis: 'x', position: 70 } });
		expect(snap.snapEdge('y', 30)).toEqual({ value: 30, guide: null });
	});
});
