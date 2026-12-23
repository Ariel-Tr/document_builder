import { IInteractionItem } from '../interfaces/interaction-item.interface';
import { IRect } from '../interfaces/rect.interface';
import { MoveInteraction } from './move-interaction.model';
import { PageGeometry } from './page-geometry.model';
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

	it('keeps an element inside its movable area', () => {
		const area = { x: 50, y: 20, width: 60, height: 40 };
		const move = new MoveInteraction(
			{ x: 0, y: 0 },
			page,
			[item({ x: 60, y: 30, width: 20, height: 10 }, 0, { bounds: area })],
			noSnap,
		);

		expect(page.toRect(move.update({ x: 100, y: -50 }, plain).changes[0].box)).toEqual({
			x: 90,
			y: 20,
			width: 20,
			height: 10,
		});
	});

	it('keeps an element inside a movable area while the area moves', () => {
		const element = { x: 60, y: 30, width: 20, height: 10 };
		const move = new MoveInteraction(
			{ x: 0, y: 0 },
			page,
			[item({ x: 50, y: 20, width: 60, height: 40 }, 0, { contains: element })],
			noSnap,
		);

		expect(page.toRect(move.update({ x: 30, y: 30 }, plain).changes[0].box)).toEqual({
			x: 60,
			y: 30,
			width: 60,
			height: 40,
		});
		expect(page.toRect(move.update({ x: -30, y: -30 }, plain).changes[0].box)).toEqual({
			x: 20,
			y: 0,
			width: 60,
			height: 40,
		});
	});

	it('stops a group when one item reaches its bounds', () => {
		const items = [
			item({ x: 10, y: 10, width: 10, height: 10 }, 0, {
				bounds: { x: 0, y: 0, width: 30, height: 30 },
			}),
			{ id: 'b', rect: { x: 40, y: 40, width: 10, height: 10 }, rotation: 0 },
		];
		const move = new MoveInteraction({ x: 0, y: 0 }, page, items, noSnap);

		expect(
			move.update({ x: 50, y: 0 }, plain).changes.map((change) => page.toRect(change.box).x),
		).toEqual([20, 50]);
	});
});
