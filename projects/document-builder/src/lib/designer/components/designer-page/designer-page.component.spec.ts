import { ComponentFixture } from '@angular/core/testing';
import { DocumentElement } from 'document-builder/core';
import { BrowserStubs } from '../../../testing/model/browser-stubs.model';
import { DesignerTestBed } from '../../../testing/model/designer-test-bed.model';
import { TestAssetStore } from '../../../testing/model/test-asset-store.model';
import { PageGeometry } from '../../../shared/model/page-geometry.model';
import { DesignerPageComponent } from './designer-page.component';

describe('DesignerPageComponent', () => {
	let bed: DesignerTestBed;
	let fixture: ComponentFixture<DesignerPageComponent>;
	let host: HTMLElement;

	beforeAll(() => {
		BrowserStubs.install();
	});

	/** Draws the first page at 1 px per mm, so pointer positions are millimetres. */
	async function render(setup: (bed: DesignerTestBed) => void = () => undefined): Promise<void> {
		bed = await DesignerTestBed.create({ config: { assetStore: new TestAssetStore() } });
		setup(bed);
		bed.selection.clear();
		bed.editor.seal();
		fixture = await bed.render(DesignerPageComponent, { page: bed.page() });
		host = fixture.nativeElement;
		vi.spyOn(sheet(), 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 210, 297));
		// jsdom only captures pointers it pressed itself.
		vi.spyOn(sheet(), 'setPointerCapture').mockImplementation(() => undefined);
	}

	function sheet(): HTMLElement {
		const found = host.querySelector<HTMLElement>('.sheet');

		if (!found) {
			throw new Error('Expected the sheet.');
		}

		return found;
	}

	function frame(element: DocumentElement): HTMLElement {
		const found = host.querySelector<HTMLElement>(`[data-element-id="${element.id}"]`);

		if (!found) {
			throw new Error('Expected the element frame.');
		}

		return found;
	}

	function rectOf(element: DocumentElement) {
		return PageGeometry.of(bed.page()).toRect(element.box);
	}

	function add(type: string, x: number, y: number): DocumentElement {
		const element = bed.actions.addElement(type, null, { x, y });

		if (!element) {
			throw new Error('Expected an element.');
		}

		return element;
	}

	function pointer(
		target: Element,
		type: string,
		x: number,
		y: number,
		init: PointerEventInit = {},
	): void {
		target.dispatchEvent(
			new PointerEvent(type, {
				bubbles: true,
				button: 0,
				buttons: 1,
				clientX: x,
				clientY: y,
				...init,
			}),
		);
	}

	function drag(target: Element, from: [number, number], to: [number, number]): void {
		pointer(target, 'pointerdown', ...from);
		pointer(sheet(), 'pointermove', ...to);
		pointer(sheet(), 'pointerup', ...to, { buttons: 0 });
	}

	it('names the page by its ID for drops', async () => {
		await render();

		expect(sheet().dataset['pageId']).toBe(bed.page().id);
	});

	it('draws elements, and watermarks below or above them', async () => {
		await render();
		const text = add('text', 50, 50);
		const below = bed.actions.addElement('watermark');
		bed.actions.addElement('watermark');

		if (below) {
			bed.actions.updateProps(below, { layer: 'below' });
		}

		bed.selection.clear();
		await fixture.whenStable();
		const children = [...sheet().children].map((child) => child.tagName.toLowerCase());

		expect(frame(text)).toBeTruthy();
		expect(children).toEqual([
			'doc-watermark-element-view',
			'doc-designer-element',
			'doc-watermark-element-view',
		]);
	});

	it('clears the selection on a click on the empty page, unless Shift is held', async () => {
		await render();
		const text = add('text', 50, 50);

		bed.selection.select(text.id);
		pointer(sheet(), 'pointerdown', 150, 250, { shiftKey: true });
		expect(bed.selection.ids()).toEqual([text.id]);

		pointer(sheet(), 'pointerdown', 150, 250);
		expect(bed.selection.ids()).toEqual([]);
	});

	it('selects and moves an element by dragging it, as one undo step', async () => {
		await render();
		const text = add('text', 50, 50);
		await fixture.whenStable();
		const before = rectOf(text);

		drag(frame(text), [50, 50], [70, 60]);

		expect(bed.selection.ids()).toEqual([text.id]);
		expect(rectOf(text).x).toBeCloseTo(before.x + 20, 3);
		expect(rectOf(text).y).toBeCloseTo(before.y + 10, 3);

		bed.editor.undo();
		expect(rectOf(text).x).toBeCloseTo(before.x, 3);
	});

	it('moves every selected element together', async () => {
		await render();
		const first = add('rectangle', 50, 50);
		const second = add('rectangle', 120, 150);
		bed.selection.set([first.id, second.id]);
		await fixture.whenStable();
		const before = rectOf(second);

		drag(frame(first), [50, 50], [60, 50]);

		expect(rectOf(second).x).toBeCloseTo(before.x + 10, 3);
	});

	it('selects one of several selected elements on a plain click, and toggles with Shift', async () => {
		await render();
		const first = add('rectangle', 50, 50);
		const second = add('rectangle', 120, 150);
		bed.selection.set([first.id, second.id]);
		await fixture.whenStable();

		pointer(frame(first), 'pointerdown', 50, 50);
		pointer(sheet(), 'pointerup', 50, 50, { buttons: 0 });
		expect(bed.selection.ids()).toEqual([first.id]);

		pointer(frame(second), 'pointerdown', 120, 150, { shiftKey: true });
		pointer(sheet(), 'pointerup', 120, 150, { buttons: 0 });
		expect(bed.selection.ids()).toEqual([first.id, second.id]);
	});

	it('ends a gesture whose release it missed', async () => {
		await render();
		const text = add('text', 50, 50);
		await fixture.whenStable();
		const before = rectOf(text);

		pointer(frame(text), 'pointerdown', 50, 50);
		pointer(sheet(), 'pointermove', 80, 80, { buttons: 0 });
		pointer(sheet(), 'pointermove', 90, 90);

		expect(rectOf(text).x).toBeCloseTo(before.x, 3);
	});

	it('resizes the selected element from a handle', async () => {
		await render();
		const shape = add('rectangle', 50, 50);
		await fixture.whenStable();
		const before = rectOf(shape);
		const handle = frame(shape).querySelector('[data-handle="se"]');

		if (!handle) {
			throw new Error('Expected the corner handle.');
		}

		drag(
			handle,
			[before.x + before.width, before.y + before.height],
			[before.x + before.width + 10, before.y + before.height + 5],
		);

		expect(rectOf(shape).width).toBeCloseTo(before.width + 10, 3);
		expect(rectOf(shape).height).toBeCloseTo(before.height + 5, 3);
	});

	it('shows and moves the movable area of the selected element the filler may move', async () => {
		await render();
		const text = add('text', 105, 100);
		bed.actions.updateCommon(text, {
			fillerMovable: true,
			movableArea: { x: 20, y: 20, width: 60, height: 40 },
		});
		bed.selection.select(text.id);
		await fixture.whenStable();
		const label = host.querySelector('.area-label');

		if (!label) {
			throw new Error('Expected the movable area.');
		}

		pointer(label, 'pointerdown', 45, 62);
		pointer(sheet(), 'pointermove', 50, 62);
		pointer(sheet(), 'pointerup', 50, 62, { buttons: 0 });

		expect(text.common.movableArea?.x).toBeCloseTo(20 + (5 / 210) * 100, 3);
	});

	it('stops a dragged element at the edge of its movable area', async () => {
		await render();
		const text = add('text', 105, 100);
		bed.actions.updateCommon(text, {
			fillerMovable: true,
			movableArea: { x: 20, y: 20, width: 60, height: 40 },
		});
		await fixture.whenStable();

		drag(frame(text), [105, 100], [5, 100]);

		expect(rectOf(text).x).toBeCloseTo(42, 3);
	});

	it('shows the grid while snapping and numbers the tab order when asked', async () => {
		await render((b) => {
			b.actions.addElement('date');
			b.actions.addElement('date');
		});

		expect(host.querySelector('.grid')).toBeNull();

		bed.viewport.snap.set(true);
		bed.viewport.showTabOrder.set(true);
		await fixture.whenStable();

		expect(host.querySelector('.grid')).not.toBeNull();
		expect([...host.querySelectorAll('.tab-badge')].map((badge) => badge.textContent)).toEqual([
			'1',
			'2',
		]);
	});

	it('shows the image of an imported page', async () => {
		await render((b) => b.actions.updatePage(b.page().id, { backgroundAssetId: 'asset-1' }));
		fixture.componentRef.setInput('page', bed.page());
		await new Promise((resolve) => setTimeout(resolve));
		await fixture.whenStable();

		expect(host.querySelector('img.background')?.getAttribute('src')).toBe('blob:test/asset-1');
	});

	it('moves focus to the next element in reading order on Tab', async () => {
		await render();
		const top = add('rectangle', 50, 30);
		const bottom = add('rectangle', 50, 150);
		bed.selection.select(top.id);
		await fixture.whenStable();
		const tab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });

		frame(top).dispatchEvent(tab);

		expect(tab.defaultPrevented).toBe(true);
		expect(bed.selection.ids()).toEqual([bottom.id]);
		expect(document.activeElement).toBe(frame(bottom));
	});
});
