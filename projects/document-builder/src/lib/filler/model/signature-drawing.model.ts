import { IPoint } from '../../shared/interfaces/point.interface';
import { IInk } from '../interfaces/ink.interface';
import { SignatureCanvas } from '../types/signature-canvas.type';

/**
 * The strokes of a signature as it is drawn. Points are fractions of the pad's width and
 * height (0 to 1), so the same drawing can be drawn on the pad at any size and on the
 * element's image. Points closer than `MIN_STEP` to the last one are dropped, and
 * strokes are drawn as curves through the midpoints between points, which smooths the
 * jitter of a pointer.
 */
export class SignatureDrawing {
	/** Smallest step between two kept points, as a fraction of the pad. */
	static readonly MIN_STEP = 0.002;

	private readonly strokes: IPoint[][] = [];
	private current: IPoint[] | null = null;

	get isEmpty(): boolean {
		return this.strokes.length === 0 && this.current === null;
	}

	get strokeCount(): number {
		return this.strokes.length;
	}

	begin(point: IPoint): void {
		this.end();
		this.current = [SignatureDrawing.clamp(point)];
	}

	extend(point: IPoint): void {
		const current = this.current;

		if (!current) {
			return;
		}

		const next = SignatureDrawing.clamp(point);
		const last = current[current.length - 1];

		if (Math.hypot(next.x - last.x, next.y - last.y) >= SignatureDrawing.MIN_STEP) {
			current.push(next);
		}
	}

	end(): void {
		if (this.current) {
			this.strokes.push(this.current);
			this.current = null;
		}
	}

	/** Removes the last finished stroke. */
	undo(): void {
		this.strokes.pop();
	}

	clear(): void {
		this.strokes.length = 0;
		this.current = null;
	}

	/** Draws every stroke, the one in progress included, on a `width` by `height` canvas. */
	draw(canvas: SignatureCanvas, width: number, height: number, ink: IInk): void {
		canvas.clearRect(0, 0, width, height);
		canvas.strokeStyle = ink.color;
		canvas.fillStyle = ink.color;
		canvas.lineWidth = ink.width;
		canvas.lineCap = 'round';
		canvas.lineJoin = 'round';

		const strokes = [...this.strokes];

		if (this.current) {
			strokes.push(this.current);
		}

		for (const stroke of strokes) {
			const points = stroke.map((point) => ({ x: point.x * width, y: point.y * height }));

			SignatureDrawing.drawStroke(canvas, points, ink.width);
		}
	}

	private static drawStroke(canvas: SignatureCanvas, points: IPoint[], width: number): void {
		const [first] = points;

		// A tap leaves a dot.
		if (points.length === 1) {
			canvas.beginPath();
			canvas.arc(first.x, first.y, width / 2, 0, Math.PI * 2);
			canvas.fill();

			return;
		}

		canvas.beginPath();
		canvas.moveTo(first.x, first.y);

		for (let index = 1; index < points.length - 1; index++) {
			const point = points[index];
			const next = points[index + 1];

			canvas.quadraticCurveTo(
				point.x,
				point.y,
				(point.x + next.x) / 2,
				(point.y + next.y) / 2,
			);
		}

		const last = points[points.length - 1];

		canvas.lineTo(last.x, last.y);
		canvas.stroke();
	}

	private static clamp(point: IPoint): IPoint {
		return {
			x: Math.min(1, Math.max(0, point.x)),
			y: Math.min(1, Math.max(0, point.y)),
		};
	}
}
