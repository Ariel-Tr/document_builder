import { TextElement } from 'document-builder/core';
import { DesignerTestBed } from '../../testing/model/designer-test-bed.model';
import { PageGeometry } from '../../shared/model/page-geometry.model';
import { PaletteItem } from '../types/palette-item.type';

/** The page sheet is drawn at 2 px per mm, from (100, 50). */
const SHEET = { left: 100, top: 50, pxPerMm: 2 };
const TEXT: PaletteItem = { kind: 'element', type: 'text' };

function pointer(type: string, x: number, y: number, buttons = 1): PointerEvent {
	return new PointerEvent(type, {
		clientX: x,
		clientY: y,
		buttons,
		button: 0,
		pointerId: 1,
		bubbles: true,
	});
}

/** Screen position of a point on the page, in mm. */
function onPage(x: number, y: number): [number, number] {
	return [SHEET.left + x * SHEET.pxPerMm, SHEET.top + y * SHEET.pxPerMm];
}

describe('PaletteDragService', () => {
	let bed: DesignerTestBed;
	let sheet: HTMLElement;
	let elementsFromPoint: typeof document.elementsFromPoint | undefined;

	beforeEach(async () => {
		bed = await DesignerTestBed.create({
			fields: [{ path: 'client.name', label: 'Client name', type: 'text' }],
		});

		const geometry = PageGeometry.of(bed.page());
		const width = geometry.widthMm * SHEET.pxPerMm;
		const height = geometry.heightMm * SHEET.pxPerMm;

		sheet = document.createElement('div');
		sheet.dataset['pageId'] = bed.page().id;
		sheet.getBoundingClientRect = () => new DOMRect(SHEET.left, SHEET.top, width, height);
		document.body.append(sheet);

		// jsdom has no layout, so hit testing is stubbed: the sheet is the only page.
		elementsFromPoint = document.elementsFromPoint;
		document.elementsFromPoint = (x: number, y: number): Element[] => {
			const inside =
				x >= SHEET.left &&
				x <= SHEET.left + width &&
				y >= SHEET.top &&
				y <= SHEET.top + height;

			if (inside) {
				return [sheet, document.body];
			}

			return [document.body];
		};
	});

	afterEach(() => {
		sheet.remove();
		document.elementsFromPoint = elementsFromPoint as typeof document.elementsFromPoint;
	});

	function press(item: PaletteItem = TEXT, x = 10, y = 10): void {
		bed.drag.start(item, pointer('pointerdown', x, y));
	}

	it('is not a drag until the pointer moves past the threshold', () => {
		press();
		document.dispatchEvent(pointer('pointermove', 11, 11));

		expect(bed.drag.drag()).toBeNull();

		document.dispatchEvent(pointer('pointerup', 11, 11, 0));

		expect(bed.drag.allowsClick()).toBe(true);
		expect(bed.template.elements()).toHaveLength(0);
	});

	it('previews the element at its default size where it would land on the page', () => {
		press();
		document.dispatchEvent(pointer('pointermove', ...onPage(100, 100)));

		const drag = bed.drag.drag();

		if (!drag) {
			throw new Error('Expected a drag.');
		}

		const size = PageGeometry.of(bed.page()).toRect(drag.element.box);

		expect(drag.element).toBeInstanceOf(TextElement);
		expect(drag.overPage).toBe(true);
		expect(drag.scale).toBeCloseTo(SHEET.pxPerMm / (96 / 25.4));
		expect(drag.widthMm).toBeCloseTo(size.width);
		expect(drag.heightMm).toBeCloseTo(size.height);
		// Centred on the pointer.
		expect(drag.x).toBeCloseTo(onPage(100 - size.width / 2, 0)[0]);
		expect(drag.y).toBeCloseTo(onPage(0, 100 - size.height / 2)[1]);
	});

	it('keeps the preview on the page near its edge, as the drop will', () => {
		press();
		document.dispatchEvent(pointer('pointermove', ...onPage(1, 1)));

		expect(bed.drag.drag()?.x).toBeCloseTo(SHEET.left);
		expect(bed.drag.drag()?.y).toBeCloseTo(SHEET.top);
	});

	it('centres the preview on the pointer away from a page', () => {
		press();
		document.dispatchEvent(pointer('pointermove', 20, 20));

		const drag = bed.drag.drag();
		const pxPerMm = bed.viewport.scale() * (96 / 25.4);

		expect(drag?.overPage).toBe(false);
		expect(drag?.x).toBeCloseTo(20 - ((drag?.widthMm ?? 0) * pxPerMm) / 2);
	});

	it('adds the element where it is released over a page', () => {
		press();
		document.dispatchEvent(pointer('pointermove', ...onPage(100, 100)));
		document.dispatchEvent(pointer('pointerup', ...onPage(100, 100), 0));

		const [element] = bed.template.elements();
		const rect = PageGeometry.of(bed.page()).toRect(element.box);

		expect(bed.drag.drag()).toBeNull();
		expect(element).toBeInstanceOf(TextElement);
		expect(rect.x + rect.width / 2).toBeCloseTo(100);
		expect(rect.y + rect.height / 2).toBeCloseTo(100);
		expect(bed.selection.ids()).toEqual([element.id]);
	});

	it('ends the drag wherever the pointer is released', () => {
		press();
		document.dispatchEvent(pointer('pointermove', ...onPage(50, 50)));
		// Released over some other part of the page: the palette item doesn't hear it.
		sheet.dispatchEvent(pointer('pointerup', ...onPage(50, 50), 0));

		expect(bed.drag.drag()).toBeNull();
		expect(bed.template.elements()).toHaveLength(1);
	});

	it('adds nothing when released away from a page', () => {
		press();
		document.dispatchEvent(pointer('pointermove', 20, 20));
		document.body.dispatchEvent(pointer('pointerup', 20, 20, 0));

		expect(bed.drag.drag()).toBeNull();
		expect(bed.template.elements()).toHaveLength(0);
	});

	it('blocks the click that follows a drag, then allows clicks again', async () => {
		press();
		document.dispatchEvent(pointer('pointermove', 20, 20));
		document.dispatchEvent(pointer('pointerup', 20, 20, 0));

		expect(bed.drag.allowsClick()).toBe(false);

		await new Promise((resolve) => setTimeout(resolve));

		expect(bed.drag.allowsClick()).toBe(true);
	});

	it('cancels on Escape, on pointer cancel and when the button is found released', () => {
		const cancels: Record<string, () => void> = {
			Escape: () =>
				document.body.dispatchEvent(
					new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
				),
			'pointer cancel': () => document.dispatchEvent(pointer('pointercancel', 20, 20)),
			'released elsewhere': () => document.dispatchEvent(pointer('pointermove', 30, 30, 0)),
		};

		for (const [name, cancel] of Object.entries(cancels)) {
			press();
			document.dispatchEvent(pointer('pointermove', ...onPage(50, 50)));
			cancel();

			expect(bed.drag.drag(), name).toBeNull();

			// Nothing is listening any more: a later release adds nothing.
			document.dispatchEvent(pointer('pointerup', ...onPage(50, 50), 0));
			expect(bed.template.elements(), name).toHaveLength(0);
		}
	});

	it('drags a data field as the element that shows it', () => {
		press({ kind: 'field', field: bed.schema.fields()[0] });
		document.dispatchEvent(pointer('pointermove', ...onPage(80, 80)));

		expect(bed.drag.drag()?.element.type).toBe('boundField');

		document.dispatchEvent(pointer('pointerup', ...onPage(80, 80), 0));
		const [element] = bed.template.elements();

		expect(element.type).toBe('boundField');
		expect(element.common.label).toBe('Client name');
		expect(element.props['path']).toBe('client.name');
	});

	it('ignores presses with other buttons', () => {
		bed.drag.start(TEXT, new PointerEvent('pointerdown', { button: 2, pointerId: 1 }));
		document.dispatchEvent(pointer('pointermove', ...onPage(50, 50)));

		expect(bed.drag.drag()).toBeNull();
	});
});
