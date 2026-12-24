import { ComponentFixture } from '@angular/core/testing';
import { DocumentPage } from 'document-builder/core';
import { FillerTestBed } from '../../../testing/model/filler-test-bed.model';
import { FillerCanvasComponent } from './filler-canvas.component';

describe('FillerCanvasComponent', () => {
	let bed: FillerTestBed;
	let fixture: ComponentFixture<FillerCanvasComponent>;
	let host: HTMLElement;

	beforeEach(async () => {
		bed = FillerTestBed.create();
		await bed.saveTemplate([], {
			pages: [new DocumentPage({ id: 'p-1' }), new DocumentPage({ id: 'p-2' })],
		});
		await bed.open();
		bed.viewport.zoom.set(100);
		fixture = await bed.render(FillerCanvasComponent);
		host = fixture.nativeElement;
	});

	/** A touch event with these fingers; jsdom can't make `Touch` objects. */
	function touch(type: string, fingers: readonly [number, number][]): Event {
		const event = new Event(type, { bubbles: true, cancelable: true });

		Object.defineProperty(event, 'touches', {
			value: fingers.map(([clientX, clientY]) => ({ clientX, clientY })),
		});
		scroll().dispatchEvent(event);

		return event;
	}

	function scroll(): HTMLElement {
		const found = host.querySelector<HTMLElement>('.scroll');

		if (!found) {
			throw new Error('Expected the scroll area.');
		}

		return found;
	}

	it('draws every page, named by its number', () => {
		const pages = [...host.querySelectorAll('section')];

		expect(pages.map((page) => page.getAttribute('aria-label'))).toEqual([
			'Page 1 of 2',
			'Page 2 of 2',
		]);
		expect(host.querySelectorAll('doc-filler-page')).toHaveLength(2);
	});

	it('zooms the pages with two fingers', () => {
		touch('touchstart', [
			[0, 0],
			[100, 0],
		]);
		const move = touch('touchmove', [
			[0, 0],
			[150, 0],
		]);

		expect(bed.viewport.zoom()).toBe(150);
		expect(move.defaultPrevented).toBe(true);

		touch('touchend', [[0, 0]]);
		touch('touchmove', [
			[0, 0],
			[300, 0],
		]);

		expect(bed.viewport.zoom()).toBe(150);
	});

	it('leaves one finger to scroll the page', () => {
		touch('touchstart', [[0, 0]]);
		const move = touch('touchmove', [[0, 50]]);

		expect(move.defaultPrevented).toBe(false);
		expect(bed.viewport.zoom()).toBe(100);
	});
});
