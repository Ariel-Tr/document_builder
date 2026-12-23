import { ComponentFixture } from '@angular/core/testing';
import { FillerTestBed } from '../../../testing/model/filler-test-bed.model';
import { TestCanvas } from '../../../testing/model/test-canvas.model';
import { SignatureDrawing } from '../../model/signature-drawing.model';
import { SignaturePadComponent } from './signature-pad.component';

describe('SignaturePadComponent', () => {
	let fixture: ComponentFixture<SignaturePadComponent>;
	let host: HTMLElement;
	let drawing: SignatureDrawing;
	let drawn: number;

	beforeEach(async () => {
		const bed = FillerTestBed.create();

		// jsdom can't draw; the drawing itself is tested in SignatureDrawing.
		vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
		drawing = new SignatureDrawing();
		fixture = await bed.render(SignaturePadComponent, {
			drawing,
			widthMm: 60,
			heightMm: 20,
			color: '#000000',
			inkWidth: 1.5,
			label: 'Signing pad',
		});
		host = fixture.nativeElement;
		drawn = 0;
		fixture.componentInstance.drawn.subscribe(() => drawn++);
		vi.spyOn(canvas(), 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 300, 100));
		// jsdom only captures pointers it pressed itself.
		vi.spyOn(canvas(), 'setPointerCapture').mockImplementation(() => undefined);
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	function canvas(): HTMLCanvasElement {
		const found = host.querySelector('canvas');

		if (!found) {
			throw new Error('Expected the canvas.');
		}

		return found;
	}

	function pointer(type: string, x: number, y: number, init: PointerEventInit = {}): void {
		canvas().dispatchEvent(
			new PointerEvent(type, { bubbles: true, button: 0, clientX: x, clientY: y, ...init }),
		);
	}

	function firstPoint(): [number, number] {
		const test = new TestCanvas();
		const moveTo = vi.spyOn(test, 'moveTo');
		const arc = vi.spyOn(test, 'arc');

		drawing.draw(test, 1, 1, { color: '#000000', width: 1 });

		const call = moveTo.mock.calls[0] ?? arc.mock.calls[0];

		return [Number(call?.[0]), Number(call?.[1])];
	}

	it("keeps the signature element's proportions", () => {
		expect(host.style.getPropertyValue('--pad-ratio')).toBe('3');
		expect(canvas().getAttribute('aria-label')).toBe('Signing pad');
	});

	it('draws a stroke with the pointer, as fractions of the pad', () => {
		pointer('pointerdown', 150, 50, { pointerId: 1 });
		pointer('pointermove', 210, 80, { pointerId: 1 });
		pointer('pointerup', 210, 80, { pointerId: 1 });

		expect(drawing.strokeCount).toBe(1);
		expect(drawn).toBe(1);
		expect(firstPoint()).toEqual([0.5, 0.5]);
	});

	it('follows one pointer at a time', () => {
		pointer('pointerdown', 30, 50, { pointerId: 1 });
		pointer('pointerdown', 90, 50, { pointerId: 2 });
		pointer('pointerup', 90, 50, { pointerId: 2 });

		expect(drawing.strokeCount).toBe(0);

		pointer('pointerup', 30, 50, { pointerId: 1 });

		expect(drawing.strokeCount).toBe(1);
	});

	it('ignores other mouse buttons', () => {
		pointer('pointerdown', 30, 50, { button: 2 });

		expect(drawing.isEmpty).toBe(true);
	});
});
