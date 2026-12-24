import { IInteractionItem } from '../../shared/interfaces/interaction-item.interface';
import { IRect } from '../../shared/interfaces/rect.interface';
import { PageGeometry } from '../../shared/model/page-geometry.model';
import { RotateInteraction } from './rotate-interaction.model';

const page = new PageGeometry(200, 100);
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
