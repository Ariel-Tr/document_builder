import { IInteractionItem } from '../interfaces/interaction-item.interface';
import { IPoint } from '../interfaces/point.interface';
import { IRect } from '../interfaces/rect.interface';
import { PageGeometry } from './page-geometry.model';
import { ResizeInteraction } from './resize-interaction.model';
import { SnapEngine } from './snap-engine.model';

const page = new PageGeometry(200, 100);
const noSnap = new SnapEngine([], [], 0, null);
const plain = { shift: false };

const item = (
	rect: IRect,
	rotation = 0,
	extra: Partial<IInteractionItem> = {},
): IInteractionItem => ({
	id: 'a',
	rect,
	rotation,
	...extra,
});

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

	it("stops at the edges of an element's movable area", () => {
		const area = { x: 10, y: 10, width: 60, height: 40 };
		const resize = new ResizeInteraction(
			{ x: 60, y: 40 },
			page,
			item(start, 0, { bounds: area }),
			'se',
			noSnap,
			2,
		);

		expect(page.toRect(resize.update({ x: 150, y: 90 }, plain).changes[0].box)).toEqual({
			x: 20,
			y: 20,
			width: 50,
			height: 30,
		});
	});

	it("doesn't let a movable area shrink past its element", () => {
		const element = { x: 30, y: 25, width: 20, height: 10 };
		const area = item(start, 0, { contains: element });
		const west = new ResizeInteraction({ x: 20, y: 30 }, page, area, 'w', noSnap, 2);
		const south = new ResizeInteraction({ x: 40, y: 40 }, page, area, 's', noSnap, 2);

		expect(page.toRect(west.update({ x: 45, y: 30 }, plain).changes[0].box)).toEqual({
			x: 30,
			y: 20,
			width: 30,
			height: 20,
		});
		expect(page.toRect(south.update({ x: 40, y: 22 }, plain).changes[0].box)).toEqual({
			x: 20,
			y: 20,
			width: 40,
			height: 15,
		});
	});

	it('limits a proportional resize by the bounds and by what the item holds', () => {
		const area = { x: 10, y: 10, width: 90, height: 40 };
		const grow = new ResizeInteraction(
			{ x: 60, y: 40 },
			page,
			item(start, 0, { bounds: area }),
			'se',
			noSnap,
			2,
		);
		const grown = page.toRect(grow.update({ x: 150, y: 90 }, { shift: true }).changes[0].box);

		expect(grown.width).toBeCloseTo(60);
		expect(grown.height).toBeCloseTo(30);

		const shrink = new ResizeInteraction(
			{ x: 60, y: 40 },
			page,
			item(start, 0, { contains: { x: 20, y: 20, width: 30, height: 5 } }),
			'se',
			noSnap,
			2,
		);
		const shrunk = page.toRect(shrink.update({ x: 0, y: 0 }, { shift: true }).changes[0].box);

		expect(shrunk.width).toBeCloseTo(30);
		expect(shrunk.height).toBeCloseTo(15);
	});

	it("keeps a rotated item's box inside its bounds", () => {
		const rotation = 30;
		const handle = corners(start, rotation)[2];
		const area = { x: 10, y: 10, width: 60, height: 40 };
		const resize = new ResizeInteraction(
			handle,
			page,
			item(start, rotation, { bounds: area }),
			'se',
			noSnap,
			2,
		);
		const next = page.toRect(
			resize.update({ x: handle.x + 80, y: handle.y + 80 }, plain).changes[0].box,
		);

		expect(PageGeometry.contains(area, next)).toBe(true);
	});
});
