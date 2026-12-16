import { Box } from './box.model';

describe('Box', () => {
	it('rounds to 4 decimals and keeps the minimum size', () => {
		expect(new Box(1.123456, 2, 0.1, 0).toJSON()).toEqual({
			x: 1.1235,
			y: 2,
			width: Box.MIN_SIZE,
			height: Box.MIN_SIZE,
		});
	});

	it('parses only objects with four finite numbers', () => {
		expect(Box.parse({ x: 1, y: 2, width: 3, height: 4 })?.toJSON()).toEqual({
			x: 1,
			y: 2,
			width: 3,
			height: 4,
		});
		expect(Box.parse({ x: 1, y: 2, width: 3 })).toBeNull();
		expect(Box.parse({ x: 1, y: 2, width: 3, height: Number.NaN })).toBeNull();
		expect(Box.parse({ x: '1', y: 2, width: 3, height: 4 })).toBeNull();
		expect(Box.parse('box')).toBeNull();
		expect(Box.parse(null)).toBeNull();
	});

	it('moves a box back onto the page, shrinking it when it is too big', () => {
		expect(new Box(95, -5, 20, 10).clampWithin().toJSON()).toEqual({
			x: 80,
			y: 0,
			width: 20,
			height: 10,
		});
		expect(new Box(0, 0, 150, 10).clampWithin().toJSON()).toEqual({
			x: 0,
			y: 0,
			width: 100,
			height: 10,
		});
	});

	it('clamps inside another area', () => {
		const area = new Box(10, 10, 30, 30);

		expect(new Box(0, 35, 10, 10).clampWithin(area).toJSON()).toEqual({
			x: 10,
			y: 30,
			width: 10,
			height: 10,
		});
	});

	it('translates, resizes, compares and checks containment', () => {
		const box = new Box(10, 10, 20, 20);

		expect(box.translate(5, -5).toJSON()).toEqual({ x: 15, y: 5, width: 20, height: 20 });
		expect(box.withSize(5, 6).toJSON()).toEqual({ x: 10, y: 10, width: 5, height: 6 });
		expect(box.right).toBe(30);
		expect(box.bottom).toBe(30);
		expect(box.equals({ x: 10, y: 10, width: 20, height: 20 })).toBe(true);
		expect(box.contains({ x: 12, y: 12, width: 5, height: 5 })).toBe(true);
		expect(box.contains({ x: 25, y: 12, width: 10, height: 5 })).toBe(false);
	});
});
