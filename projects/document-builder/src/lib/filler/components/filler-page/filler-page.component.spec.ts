import { ComponentFixture } from '@angular/core/testing';
import { WatermarkElement } from 'document-builder/core';
import { FillerTestBed } from '../../../testing/model/filler-test-bed.model';
import { FillerPageComponent } from './filler-page.component';

describe('FillerPageComponent', () => {
	let bed: FillerTestBed;
	let fixture: ComponentFixture<FillerPageComponent>;
	let host: HTMLElement;

	/** Draws the page at 1 px per mm, so pointer positions are millimetres. */
	async function render(): Promise<void> {
		bed = FillerTestBed.create();
		await bed.saveTemplate(
			[
				bed.element('text', {
					id: 'top',
					fillerMovable: true,
					movableArea: { x: 0, y: 0, width: 50, height: 50 },
					box: { x: 10, y: 10, width: 20, height: 10 },
				}),
				bed.element('date', {
					id: 'later',
					required: true,
					tabOrder: null,
					box: { x: 10, y: 60, width: 20, height: 5 },
					props: { source: 'filler' },
				}),
				bed.element('date', {
					id: 'first',
					tabOrder: 1,
					box: { x: 10, y: 80, width: 20, height: 5 },
					props: { source: 'filler' },
				}),
			],
			{ watermarks: [watermark('under', 'below'), watermark('over', 'above')] },
		);
		await bed.open();
		bed.viewport.zoom.set(100);
		fixture = await bed.render(FillerPageComponent, { page: bed.session.pages()[0] });
		host = fixture.nativeElement;
		vi.spyOn(sheet(), 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 210, 297));
		vi.spyOn(sheet(), 'setPointerCapture').mockImplementation(() => undefined);
	}

	function watermark(id: string, layer: 'below' | 'above'): WatermarkElement {
		const element = bed.element('watermark', { id, props: { layer } });

		if (!(element instanceof WatermarkElement)) {
			throw new Error('Expected a watermark.');
		}

		return element;
	}

	function sheet(): HTMLElement {
		const found = host.querySelector<HTMLElement>('.sheet');

		if (!found) {
			throw new Error('Expected the sheet.');
		}

		return found;
	}

	function frame(id: string): HTMLElement {
		const found = host.querySelector<HTMLElement>(`[data-element-id="${id}"]`);

		if (!found) {
			throw new Error(`Expected element "${id}".`);
		}

		return found;
	}

	function pointer(target: Element, type: string, x: number, y: number, buttons = 1): void {
		target.dispatchEvent(
			new PointerEvent(type, { bubbles: true, button: 0, buttons, clientX: x, clientY: y }),
		);
	}

	it('puts inputs and movable elements in tab order and keeps the designed stacking', async () => {
		await render();
		const ids = [...host.querySelectorAll<HTMLElement>('[data-element-id]')].map(
			(item) => item.dataset['elementId'],
		);

		// Numbered first, then reading order: the movable note sits above the later date.
		expect(ids).toEqual(['first', 'top', 'later']);
		expect(frame('top').style.zIndex).toBe('1');
		expect(frame('first').style.zIndex).toBe('3');
	});

	it('draws watermarks below and above the elements', async () => {
		await render();
		const layers = host.querySelectorAll<HTMLElement>('.layer');

		expect(layers[0].querySelector('doc-watermark-element-view')).toBeTruthy();
		expect(layers[1].style.zIndex).toBe('4');
		expect(layers[1].querySelector('doc-watermark-element-view')).toBeTruthy();
	});

	it('outlines what is still missing, until the document is completed', async () => {
		await render();

		expect(frame('later').classList).toContain('missing');
		expect(frame('first').classList).not.toContain('missing');
	});

	it('drags a movable element inside its area', async () => {
		await render();
		const grip = host.querySelector('[data-element-id="top"] .grip');

		if (!grip) {
			throw new Error('Expected the grip.');
		}

		pointer(grip, 'pointerdown', 30, 35);
		pointer(sheet(), 'pointermove', 130, 35);
		pointer(sheet(), 'pointerup', 130, 35, 0);
		await fixture.whenStable();

		expect(bed.session.boxFor(bed.find('top')).x).toBeCloseTo(30);
		expect(frame('top').style.left).toBe('30%');
	});

	it('resizes from a handle', async () => {
		await render();
		const handle = host.querySelector('[data-element-id="top"] [data-handle="e"]');

		if (!handle) {
			throw new Error('Expected the handle.');
		}

		pointer(handle, 'pointerdown', 63, 35);
		pointer(sheet(), 'pointermove', 73.5, 35);
		pointer(sheet(), 'pointerup', 73.5, 35, 0);

		expect(bed.session.boxFor(bed.find('top')).width).toBeCloseTo(25);
	});

	it('waits for the drag threshold before moving', async () => {
		await render();
		const grip = host.querySelector('[data-element-id="top"] .grip');

		if (!grip) {
			throw new Error('Expected the grip.');
		}

		pointer(grip, 'pointerdown', 30, 35);
		pointer(sheet(), 'pointermove', 31, 35);

		expect(bed.session.boxFor(bed.find('top')).x).toBe(10);
	});

	it('moves and resizes with the keyboard, staying in the area', async () => {
		await render();
		const grip = host.querySelector('[data-element-id="top"] .grip');

		if (!grip) {
			throw new Error('Expected the grip.');
		}

		grip.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
		expect(bed.session.boxFor(bed.find('top')).x).toBeCloseTo(10 + 100 / 210);

		grip.dispatchEvent(
			new KeyboardEvent('keydown', { key: 'ArrowDown', altKey: true, bubbles: true }),
		);
		expect(bed.session.boxFor(bed.find('top')).height).toBeCloseTo(10 + 100 / 297);

		for (let step = 0; step < 30; step++) {
			grip.dispatchEvent(
				new KeyboardEvent('keydown', { key: 'ArrowRight', shiftKey: true, bubbles: true }),
			);
		}

		expect(bed.session.boxFor(bed.find('top')).x).toBeCloseTo(30);
	});

	it('shows the document read-only once completed', async () => {
		await render();
		bed.session.setInput(bed.find('later'), { kind: 'date', value: '2026-12-23' });
		await bed.session.complete();
		await fixture.whenStable();

		expect(host.querySelector('.grip')).toBeNull();
		expect(host.querySelector('input')).toBeNull();
		expect(host.querySelector('.missing')).toBeNull();
	});
});
