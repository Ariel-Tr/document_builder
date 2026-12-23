import { TestCanvas } from '../../testing/model/test-canvas.model';
import { SignatureDrawing } from './signature-drawing.model';

describe('SignatureDrawing', () => {
	const ink = { color: '#1a2b3c', width: 4 };

	it('starts empty', () => {
		const drawing = new SignatureDrawing();

		expect(drawing.isEmpty).toBe(true);
		expect(drawing.strokeCount).toBe(0);
	});

	it('is not empty while a stroke is being drawn', () => {
		const drawing = new SignatureDrawing();

		drawing.begin({ x: 0.1, y: 0.1 });

		expect(drawing.isEmpty).toBe(false);
		expect(drawing.strokeCount).toBe(0);

		drawing.end();

		expect(drawing.strokeCount).toBe(1);
	});

	it('undoes the last stroke and clears all of them', () => {
		const drawing = new SignatureDrawing();

		for (const x of [0.1, 0.5]) {
			drawing.begin({ x, y: 0.5 });
			drawing.extend({ x: x + 0.1, y: 0.5 });
			drawing.end();
		}

		drawing.undo();
		expect(drawing.strokeCount).toBe(1);

		drawing.clear();
		expect(drawing.isEmpty).toBe(true);
	});

	it('ignores points before a stroke begins', () => {
		const drawing = new SignatureDrawing();

		drawing.extend({ x: 0.5, y: 0.5 });
		drawing.end();

		expect(drawing.isEmpty).toBe(true);
	});

	it('draws a tap as a dot in the ink colour', () => {
		const drawing = new SignatureDrawing();
		const canvas = new TestCanvas();

		drawing.begin({ x: 0.5, y: 0.5 });
		drawing.end();
		drawing.draw(canvas, 100, 50, ink);

		expect(canvas.calls).toEqual(['clearRect', 'beginPath', 'arc', 'fill']);
		expect(canvas.fillStyle).toBe('#1a2b3c');
		expect(canvas.lineCap).toBe('round');
	});

	it('draws a stroke as curves through the midpoints, ending at the last point', () => {
		const drawing = new SignatureDrawing();
		const canvas = new TestCanvas();

		drawing.begin({ x: 0, y: 0 });
		drawing.extend({ x: 0.2, y: 0.1 });
		drawing.extend({ x: 0.4, y: 0.3 });
		drawing.extend({ x: 0.6, y: 0.2 });
		drawing.draw(canvas, 100, 50, ink);

		expect(canvas.calls).toEqual([
			'clearRect',
			'beginPath',
			'moveTo',
			'quadraticCurveTo',
			'quadraticCurveTo',
			'lineTo',
			'stroke',
		]);
		expect(canvas.lineWidth).toBe(4);
		expect(canvas.strokeStyle).toBe('#1a2b3c');
	});

	it('drops points too close to the last one', () => {
		const drawing = new SignatureDrawing();
		const canvas = new TestCanvas();

		drawing.begin({ x: 0.5, y: 0.5 });
		drawing.extend({ x: 0.5005, y: 0.5 });
		drawing.end();
		drawing.draw(canvas, 100, 50, ink);

		expect(canvas.calls).toContain('arc');
	});

	it('keeps points on the pad', () => {
		const drawing = new SignatureDrawing();
		const canvas = new TestCanvas();
		const moveTo = vi.spyOn(canvas, 'moveTo');

		drawing.begin({ x: -0.5, y: 1.5 });
		drawing.extend({ x: 0.5, y: 0.5 });
		drawing.draw(canvas, 200, 100, ink);

		expect(moveTo).toHaveBeenCalledWith(0, 100);
	});
});
