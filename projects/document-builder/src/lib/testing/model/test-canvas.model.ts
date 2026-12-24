import { SignatureCanvas } from '../../filler/types/signature-canvas.type';

/**
 * A 2D canvas for tests, which jsdom can't draw on: records the calls made to it. Spy on
 * a method to see its arguments.
 */
export class TestCanvas implements SignatureCanvas {
	readonly calls: string[] = [];

	fillStyle: string | CanvasGradient | CanvasPattern = '';
	strokeStyle: string | CanvasGradient | CanvasPattern = '';
	lineWidth = 1;
	lineCap: CanvasLineCap = 'butt';
	lineJoin: CanvasLineJoin = 'miter';

	arc(_x: number, _y: number): void {
		this.calls.push('arc');
	}

	beginPath(): void {
		this.calls.push('beginPath');
	}

	clearRect(): void {
		this.calls.push('clearRect');
	}

	fill(): void {
		this.calls.push('fill');
	}

	lineTo(_x: number, _y: number): void {
		this.calls.push('lineTo');
	}

	moveTo(_x: number, _y: number): void {
		this.calls.push('moveTo');
	}

	quadraticCurveTo(_cpx: number, _cpy: number, _x: number, _y: number): void {
		this.calls.push('quadraticCurveTo');
	}

	stroke(): void {
		this.calls.push('stroke');
	}
}
