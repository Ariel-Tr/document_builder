import { IInteractionItem } from '../interfaces/interaction-item.interface';
import { IPoint } from '../interfaces/point.interface';
import { IRect } from '../interfaces/rect.interface';
import { MoveInteraction } from './move-interaction.model';
import { PageGeometry } from './page-geometry.model';
import { ResizeInteraction } from './resize-interaction.model';
import { RotateInteraction } from './rotate-interaction.model';
import { SnapEngine } from './snap-engine.model';

const page = new PageGeometry(200, 100);
const noSnap = new SnapEngine([], [], 0, null);
const plain = { shift: false };

const item = (rect: IRect, rotation = 0): IInteractionItem => ({ id: 'a', rect, rotation });

const rectOf = (box: { x: number; y: number; width: number; height: number }): IRect =>
	page.toRect(box);

/** The four corners of a rotated rect, clockwise from the top-left. */
const corners = (rect: IRect, rotation: number): IPoint[] => {
	const centre = PageGeometry.center(rect);

	return [
		{ x: -rect.width / 2, y: -rect.height / 2 },
		{ x: rect.width / 2, y: -rect.height / 2 },
		{ x: rect.width / 2, y: rect.height / 2 },
		{ x: -rect.width / 2, y: rect.height / 2 },
	].map((corner) => {
		const turned = PageGeometry.rotate(corner, rotation);

		return { x: centre.x + turned.x, y: centre.y + turned.y };
	});
};

describe('PageGeometry', () => {
	it('converts between percent of the page and millimetres', () => {
		const rect = page.toRect({ x: 10, y: 20, width: 50, height: 5 });

		expect(rect).toEqual({ x: 20, y: 20, width: 100, height: 5 });
		expect(page.toBox(rect).toJSON()).toEqual({ x: 10, y: 20, width: 50, height: 5 });
	});

	it('keeps rects on the page and rotates clockwise like CSS', () => {
		expect(page.clamp({ x: 190, y: -5, width: 20, height: 10 })).toEqual({
			x: 180,
			y: 0,
			width: 20,
			height: 10,
		});

		const turned = PageGeometry.rotate({ x: 1, y: 0 }, 90);

		expect(turned.x).toBeCloseTo(0);
		expect(turned.y).toBeCloseTo(1);
	});
});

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

describe('MoveInteraction', () => {
	it('moves every item by the same distance', () => {
		const items = [
			{ id: 'a', rect: { x: 10, y: 10, width: 10, height: 10 }, rotation: 0 },
			{ id: 'b', rect: { x: 40, y: 30, width: 20, height: 10 }, rotation: 0 },
		];
		const move = new MoveInteraction({ x: 0, y: 0 }, page, items, noSnap);
		const result = move.update({ x: 20, y: 5 }, plain);

		expect(result.changes.map((change) => page.toRect(change.box))).toEqual([
			{ x: 30, y: 15, width: 10, height: 10 },
			{ x: 60, y: 35, width: 20, height: 10 },
		]);
	});

	it('snaps the group to the page centre and keeps it on the page', () => {
		const snap = SnapEngine.forPage(page, [], 2, null);
		const move = new MoveInteraction(
			{ x: 0, y: 0 },
			page,
			[item({ x: 10, y: 10, width: 20, height: 10 })],
			snap,
		);

		const centred = move.update({ x: 79, y: 0 }, plain);
		expect(page.toRect(centred.changes[0].box).x).toBeCloseTo(90);
		expect(centred.guides).toContainEqual({ axis: 'x', position: 100 });

		const offPage = move.update({ x: 500, y: 500 }, plain);
		expect(page.toRect(offPage.changes[0].box)).toEqual({
			x: 180,
			y: 90,
			width: 20,
			height: 10,
		});
	});
});

describe('ResizeInteraction', () => {
	const start = { x: 20, y: 20, width: 40, height: 20 };

	it('moves only the edges of the handle', () => {
		const resize = new ResizeInteraction({ x: 60, y: 40 }, page, item(start), 'se', noSnap, 2);
		const grown = resize.update({ x: 70, y: 50 }, plain);

		expect(page.toRect(grown.changes[0].box)).toEqual({ x: 20, y: 20, width: 50, height: 30 });

		const west = new ResizeInteraction({ x: 20, y: 30 }, page, item(start), 'w', noSnap, 2);
		const narrowed = west.update({ x: 30, y: 99 }, plain);

		expect(page.toRect(narrowed.changes[0].box)).toEqual({
			x: 30,
			y: 20,
			width: 30,
			height: 20,
		});
	});

	it('stops at the minimum size and at the page edge', () => {
		const resize = new ResizeInteraction({ x: 60, y: 40 }, page, item(start), 'se', noSnap, 2);

		expect(page.toRect(resize.update({ x: 0, y: 0 }, plain).changes[0].box)).toMatchObject({
			width: 2,
			height: 2,
		});
		expect(page.toRect(resize.update({ x: 500, y: 500 }, plain).changes[0].box)).toEqual({
			x: 20,
			y: 20,
			width: 180,
			height: 80,
		});
	});

	it('keeps the proportions with Shift on a corner', () => {
		const resize = new ResizeInteraction({ x: 60, y: 40 }, page, item(start), 'se', noSnap, 2);
		const rect = page.toRect(resize.update({ x: 100, y: 45 }, { shift: true }).changes[0].box);

		expect(rect.width / rect.height).toBeCloseTo(2);
		expect(rect.width).toBeCloseTo(80);
	});

	it('keeps the opposite corner of a rotated item in place', () => {
		const rotation = 30;
		const handle = corners(start, rotation)[2];
		const resize = new ResizeInteraction(handle, page, item(start, rotation), 'se', noSnap, 2);
		const result = resize.update({ x: handle.x + 5, y: handle.y + 8 }, plain);
		const next = page.toRect(result.changes[0].box);

		const before = corners(start, rotation)[0];
		const after = corners(next, rotation)[0];

		expect(after.x).toBeCloseTo(before.x, 2);
		expect(after.y).toBeCloseTo(before.y, 2);
		expect(next.width).toBeGreaterThan(start.width);
	});

	it('snaps the moving edge of an unrotated item', () => {
		const snap = SnapEngine.forPage(page, [{ x: 100, y: 0, width: 10, height: 10 }], 2, null);
		const resize = new ResizeInteraction({ x: 60, y: 30 }, page, item(start), 'e', snap, 2);
		const result = resize.update({ x: 99, y: 30 }, plain);

		expect(page.toRect(result.changes[0].box).width).toBeCloseTo(80);
		expect(result.guides).toEqual([{ axis: 'x', position: 100 }]);
	});
});

describe('RotateInteraction', () => {
	const square = { x: 40, y: 40, width: 20, height: 20 };

	it('turns by the angle the pointer moves around the centre', () => {
		const rotate = new RotateInteraction({ x: 50, y: 30 }, page, item(square), 15);

		expect(rotate.update({ x: 60, y: 50 }, plain).changes[0].rotation).toBeCloseTo(90);
		expect(rotate.update({ x: 40, y: 50 }, plain).changes[0].rotation).toBeCloseTo(270);
	});

	it('snaps to steps with Shift', () => {
		const rotate = new RotateInteraction({ x: 50, y: 30 }, page, item(square, 10), 15);

		// 10° plus the pointer's 48° turn is 58°, which snaps to 60°.
		expect(rotate.update({ x: 60, y: 41 }, { shift: true }).changes[0].rotation).toBe(60);
	});
});
