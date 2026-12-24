import { ComponentFixture } from '@angular/core/testing';
import { FillerTestBed } from '../../../testing/model/filler-test-bed.model';
import { FillerAdjustPanelComponent } from './filler-adjust-panel.component';

describe('FillerAdjustPanelComponent', () => {
	let bed: FillerTestBed;
	let fixture: ComponentFixture<FillerAdjustPanelComponent>;
	let host: HTMLElement;
	let grip: HTMLButtonElement;

	async function render(open = true): Promise<void> {
		bed = FillerTestBed.create();
		await bed.saveTemplate([
			bed.element('text', {
				id: 'note',
				label: 'Note',
				fillerMovable: true,
				movableArea: { x: 0, y: 0, width: 50, height: 50 },
				box: { x: 10, y: 10, width: 20, height: 10 },
			}),
		]);
		await bed.open();
		grip = document.createElement('button');
		document.body.append(grip);

		let target = null;

		if (open) {
			target = { element: bed.find('note'), anchor: grip, label: 'Note' };
		}

		fixture = await bed.render(FillerAdjustPanelComponent, { target });
		host = fixture.nativeElement;
	}

	afterEach(() => {
		grip.remove();
	});

	function button(label: string): HTMLButtonElement {
		const found = host.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`);

		if (!found) {
			throw new Error(`Expected "${label}".`);
		}

		return found;
	}

	async function press(label: string, init: MouseEventInit = {}): Promise<void> {
		button(label).dispatchEvent(new MouseEvent('click', { bubbles: true, ...init }));
		await fixture.whenStable();
	}

	function box(): ReturnType<FillerTestBed['session']['boxFor']> {
		return bed.session.boxFor(bed.find('note'));
	}

	it('opens next to the grip, named after the element', async () => {
		await render();

		expect(host.querySelector('[popover]')?.hasAttribute('data-popover-open')).toBe(true);
		expect(host.querySelector('h2')?.textContent).toBe('Move Note');
	});

	it('stays closed without an element', async () => {
		await render(false);

		expect(host.querySelector('[popover]')?.hasAttribute('data-popover-open')).toBe(false);
	});

	it('moves the element a millimetre a press, or five with Shift', async () => {
		await render();
		await press('Move up');

		expect(box().y).toBeCloseTo(10 - 100 / 297);

		await press('Move right', { shiftKey: true });

		expect(box().x).toBeCloseTo(10 + 500 / 210);

		await press('Move left');
		await press('Move down');

		expect(box().x).toBeCloseTo(10 + 400 / 210);
		expect(box().y).toBeCloseTo(10);
	});

	it('changes the width and height, showing them in millimetres', async () => {
		await render();
		await press('Wider');
		await press('Taller', { shiftKey: true });

		expect(bed.session.sizeOf(bed.find('note')).widthMm).toBeCloseTo(43);
		expect(bed.session.sizeOf(bed.find('note')).heightMm).toBeCloseTo(34.7);
		expect(host.textContent).toContain('43 mm');

		await press('Narrower');
		await press('Shorter');

		expect(bed.session.sizeOf(bed.find('note')).widthMm).toBeCloseTo(42);
		expect(bed.session.sizeOf(bed.find('note')).heightMm).toBeCloseTo(33.7);
	});

	it('reads out where the element is after each step', async () => {
		await render();
		await press('Move right');

		expect(host.querySelector('[role=status]')?.textContent).toBe(
			'22 mm from the left, 29.7 mm from the top, 42 by 29.7 mm',
		);
	});

	it('asks to close with Done', async () => {
		await render();
		let closes = 0;

		fixture.componentInstance.closed.subscribe(() => closes++);
		[...host.querySelectorAll('button')]
			.find((item) => item.textContent?.trim() === 'Done')
			?.click();

		expect(closes).toBe(1);
	});
});
