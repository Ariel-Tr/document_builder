import { ElementRegistry } from 'document-builder/core';
import { PageGeometry } from './page-geometry.model';

const page = new PageGeometry(200, 100);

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

	it('fits a rect inside any bounds, shrinking it when it is larger', () => {
		const bounds = { x: 10, y: 10, width: 50, height: 30 };

		expect(PageGeometry.fit({ x: 0, y: 35, width: 20, height: 10 }, bounds)).toEqual({
			x: 10,
			y: 30,
			width: 20,
			height: 10,
		});
		expect(PageGeometry.fit({ x: 0, y: 0, width: 80, height: 10 }, bounds)).toEqual({
			x: 10,
			y: 10,
			width: 50,
			height: 10,
		});
	});

	it('tells whether one rect lies inside another', () => {
		const outer = { x: 10, y: 10, width: 50, height: 30 };

		expect(PageGeometry.contains(outer, { x: 10, y: 10, width: 50, height: 30 })).toBe(true);
		expect(PageGeometry.contains(outer, { x: 9, y: 10, width: 10, height: 10 })).toBe(false);
		expect(PageGeometry.contains(outer, { x: 55, y: 10, width: 10, height: 10 })).toBe(false);
	});

	it('bounds an element by its movable area only while the filler can move it', () => {
		const area = { x: 10, y: 20, width: 50, height: 50 };
		const common = {
			...ElementRegistry.withBuiltIns().create('text').common,
			movableArea: area,
		};

		expect(page.boundsOf({ ...common, fillerMovable: true })).toEqual(page.toRect(area));
		expect(page.boundsOf({ ...common, fillerMovable: false })).toEqual(page.rect);
		expect(page.boundsOf({ ...common, fillerMovable: true, movableArea: null })).toEqual({
			x: 0,
			y: 0,
			width: 200,
			height: 100,
		});
	});
});
