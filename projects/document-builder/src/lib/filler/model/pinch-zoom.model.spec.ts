import { PinchZoom } from './pinch-zoom.model';

describe('PinchZoom', () => {
	it('zooms by how far the fingers move apart', () => {
		const pinch = new PinchZoom({ x: 0, y: 0 }, { x: 100, y: 0 }, 100, 50, 200);

		expect(pinch.update({ x: 0, y: 0 }, { x: 150, y: 0 })).toBe(150);
		expect(pinch.update({ x: 0, y: 0 }, { x: 0, y: 75 })).toBe(75);
	});

	it('stays between the lowest and the highest zoom', () => {
		const pinch = new PinchZoom({ x: 0, y: 0 }, { x: 100, y: 0 }, 100, 50, 200);

		expect(pinch.update({ x: 0, y: 0 }, { x: 500, y: 0 })).toBe(200);
		expect(pinch.update({ x: 0, y: 0 }, { x: 10, y: 0 })).toBe(50);
	});

	it('keeps the zoom when the fingers touched down in one place', () => {
		const pinch = new PinchZoom({ x: 5, y: 5 }, { x: 5, y: 5 }, 125, 50, 200);

		expect(pinch.update({ x: 0, y: 0 }, { x: 100, y: 0 })).toBe(125);
	});
});
