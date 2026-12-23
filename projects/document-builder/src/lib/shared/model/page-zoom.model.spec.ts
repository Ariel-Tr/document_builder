import { PageZoom } from './page-zoom.model';

describe('PageZoom', () => {
	const a4 = { widthMm: 210, heightMm: 297 };
	const landscape = { widthMm: 297, heightMm: 210 };
	const levels = [50, 75, 100, 150, 200];

	it('turns a percentage into a scale', () => {
		expect(PageZoom.scale(150, [a4], { width: 0, height: 0 }, 32)).toBe(1.5);
	});

	it('fits the widest page inside the area, less the padding', () => {
		const width = 297 * PageZoom.PX_PER_MM + 64;

		expect(
			PageZoom.scale('fit-width', [a4, landscape], { width, height: 100 }, 32),
		).toBeCloseTo(1);
	});

	it('also fits the tallest page for fit-page', () => {
		const area = { width: 10_000, height: 297 * PageZoom.PX_PER_MM * 0.5 + 64 };

		expect(PageZoom.scale('fit-page', [a4], area, 32)).toBeCloseTo(0.5);
	});

	it('gives 1 until the area is measured, and keeps fitting within its limits', () => {
		expect(PageZoom.scale('fit-width', [a4], { width: 0, height: 0 }, 32)).toBe(1);
		expect(PageZoom.scale('fit-width', [], { width: 800, height: 600 }, 32)).toBe(1);
		expect(PageZoom.scale('fit-width', [a4], { width: 65, height: 600 }, 32)).toBe(
			PageZoom.MIN_FIT,
		);
		expect(PageZoom.scale('fit-width', [a4], { width: 100_000, height: 600 }, 32)).toBe(
			PageZoom.MAX_FIT,
		);
	});

	it('steps through the zoom levels and stops at the ends', () => {
		expect(PageZoom.zoomIn(100, levels)).toBe(150);
		expect(PageZoom.zoomIn(112, levels)).toBe(150);
		expect(PageZoom.zoomIn(200, levels)).toBe(200);
		expect(PageZoom.zoomOut(100, levels)).toBe(75);
		expect(PageZoom.zoomOut(44, levels)).toBe(50);
	});
});
