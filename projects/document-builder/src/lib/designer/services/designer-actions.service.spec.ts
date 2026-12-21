import { TestBed } from '@angular/core/testing';
import { DocumentElement } from 'document-builder/core';
import { ElementCatalogService } from '../../elements/services/element-catalog.service';
import { DesignerTestBed } from '../../testing/model/designer-test-bed.model';
import { IRect } from '../interfaces/rect.interface';
import { PageGeometry } from '../model/page-geometry.model';

describe('DesignerActionsService', () => {
	let bed: DesignerTestBed;

	beforeEach(async () => {
		bed = await DesignerTestBed.create();
	});

	function geometry(): PageGeometry {
		return PageGeometry.of(bed.page());
	}

	function rectOf(element: DocumentElement): IRect {
		return geometry().toRect(element.box);
	}

	/** Stored boxes are rounded percentages, so millimetres are compared to 3 places. */
	function expectRect(element: DocumentElement, expected: Partial<IRect>): void {
		const rect = rectOf(element);

		for (const [key, value] of Object.entries(expected)) {
			expect(rect[key as keyof IRect], key).toBeCloseTo(value, 3);
		}
	}

	/** A selected text element at `rect` (mm). */
	function textAt(rect: IRect): DocumentElement {
		const element = bed.actions.addElement('text');

		if (!element) {
			throw new Error('Expected an element.');
		}

		bed.actions.updateRect(element, rect);
		bed.selection.select(element.id);

		return element;
	}

	describe('adding by click', () => {
		const MARGIN = 15;
		const GAP = 3;

		function add(type = 'text'): DocumentElement {
			const element = bed.actions.addElement(type);

			if (!element) {
				throw new Error('Expected an element.');
			}

			return element;
		}

		function pageOf(element: DocumentElement): number {
			return bed.template.pageIndex(bed.editor.pageOf(element.id) ?? '');
		}

		it('stacks each element below the last, at the left margin', () => {
			const first = add();
			const second = add('rectangle');

			expectRect(first, { x: MARGIN, y: MARGIN });
			expectRect(second, { x: MARGIN, y: MARGIN + rectOf(first).height + GAP });
		});

		it('stacks a data field the same way', () => {
			const first = add();
			const field = bed.actions.addField({
				path: 'client.name',
				label: 'Name',
				type: 'text',
			});

			expect(field?.type).toBe('boundField');
			expectRect(field ?? first, { y: MARGIN + rectOf(first).height + GAP });
		});

		it('continues on the next page when the page is full', () => {
			bed.actions.addPage();
			bed.selection.activatePage(bed.page(0).id);
			textAt({ x: 20, y: 250, width: 40, height: 30 });

			const next = add();

			expect(pageOf(next)).toBe(1);
			expectRect(next, { x: MARGIN, y: MARGIN });
			expect(bed.selection.activePageId()).toBe(bed.page(1).id);
		});

		it('adds a page when the last one is full, in one undo step', () => {
			textAt({ x: 20, y: 250, width: 40, height: 30 });
			const before = bed.snapshot();

			const next = add();

			expect(bed.template.pages).toHaveLength(2);
			expect(pageOf(next)).toBe(1);
			expect(bed.editor.undoLabelKey()).toBe('command.addElement');

			bed.editor.undo();
			expect(bed.snapshot()).toBe(before);
		});

		it('uses its default spot when the page limit leaves no room', () => {
			bed.actions.updateTemplate({ pageLimit: 1 });
			textAt({ x: 20, y: 250, width: 40, height: 30 });

			const next = add();
			const defaults = TestBed.inject(ElementCatalogService).registry.create('text');

			expect(bed.template.pages).toHaveLength(1);
			expect(next.box.toJSON()).toEqual(defaults.box.toJSON());
		});

		it('leaves watermarks where their type puts them', () => {
			const watermark = add('watermark');
			const defaults = TestBed.inject(ElementCatalogService).registry.create('watermark');

			expect(watermark.box.toJSON()).toEqual(defaults.box.toJSON());
			expect(bed.template.watermarks).toContain(watermark);
		});
	});

	describe('data fields', () => {
		it('shows each field type with the element that fits it', () => {
			const cases = [
				[{ path: 'a', label: 'A', type: 'text' }, 'boundField', { path: 'a' }],
				[{ path: 'b', label: 'B', type: 'number' }, 'boundField', { format: 'number' }],
				[{ path: 'c', label: 'C', type: 'date' }, 'date', { source: 'data', path: 'c' }],
				[
					{ path: 'd', label: 'D', type: 'imageUrl' },
					'image',
					{ source: 'data', path: 'd' },
				],
				[{ path: 'e', label: 'E', type: 'boolean' }, 'boundField', { path: 'e' }],
			] as const;

			for (const [field, type, props] of cases) {
				const element = bed.actions.addField(field);

				expect(element?.type, field.type).toBe(type);
				expect(element?.props, field.type).toMatchObject(props);
				expect(element?.common.label, field.type).toBe(field.label);
			}
		});

		it("formats a currency field in the field's currency", () => {
			const priced = bed.actions.addField({
				path: 'total',
				label: 'Total',
				type: 'currency',
				currency: 'EUR',
			});
			const plain = bed.actions.addField({ path: 'fee', label: 'Fee', type: 'currency' });

			expect(priced?.props).toMatchObject({ format: 'currency', currency: 'EUR' });
			expect(plain?.props).toMatchObject({ format: 'currency', currency: '' });
		});
	});

	describe('properties', () => {
		it('gives a text border a 1 pt width when a style is chosen, in one undo step', () => {
			const element = textAt({ x: 20, y: 20, width: 40, height: 10 });
			const before = bed.snapshot();

			bed.actions.updateProps(element, { borderStyle: 'solid' });

			expect(element.props).toMatchObject({ borderStyle: 'solid', borderWidth: 1 });

			bed.editor.undo();
			expect(bed.snapshot()).toBe(before);
		});

		it('keeps a border width that was set before', () => {
			const element = textAt({ x: 20, y: 20, width: 40, height: 10 });

			bed.actions.updateProps(element, { borderStyle: 'solid' });
			bed.actions.updateProps(element, { borderWidth: 0 });
			bed.actions.updateProps(element, { borderStyle: 'dashed' });

			expect(element.props).toMatchObject({ borderStyle: 'dashed', borderWidth: 0 });
		});
	});

	describe('movable areas', () => {
		const AREA: IRect = { x: 20, y: 20, width: 100, height: 60 };

		/** A selected text element the filler may move inside `AREA`. */
		function movable(rect: IRect): DocumentElement {
			const element = textAt(rect);

			bed.actions.updateCommon(element, {
				fillerMovable: true,
				movableArea: geometry().toBox(AREA),
			});

			return element;
		}

		it('keeps a nudged element inside its area', () => {
			const element = movable({ x: 25, y: 25, width: 40, height: 10 });

			bed.actions.nudge(-20, -20);

			expectRect(element, { x: 20, y: 20 });
		});

		it('stops a keyboard resize at the edge of the area', () => {
			const element = movable({ x: 60, y: 25, width: 40, height: 10 });

			bed.actions.resizeBy(50, 100);

			expectRect(element, { width: 60, height: 55 });
		});

		it('keeps position and size typed in the panel inside the area', () => {
			const element = movable({ x: 25, y: 25, width: 40, height: 10 });

			bed.actions.updateRect(element, { x: 200, width: 300 });

			expectRect(element, { x: 20, width: 100 });
		});

		it('keeps a duplicate inside the shared area', () => {
			const original = movable({ x: 75, y: 65, width: 40, height: 10 });

			bed.actions.duplicateSelection();
			const [copy] = bed.selection.elements();

			expect(PageGeometry.contains(AREA, rectOf(copy))).toBe(true);
			expect(copy.common.movableArea).toEqual(original.common.movableArea);
		});

		it('ignores the area while the filler may not move the element', () => {
			const element = movable({ x: 25, y: 25, width: 40, height: 10 });

			bed.actions.updateCommon(element, { fillerMovable: false });
			bed.actions.nudge(-20, -20);

			expectRect(element, { x: 5, y: 5 });
		});

		it('grows an earlier area to hold the element when the filler may move it again', () => {
			const element = movable({ x: 25, y: 25, width: 40, height: 10 });

			bed.actions.updateCommon(element, { fillerMovable: false });
			bed.actions.updateRect(element, { x: 150, y: 85 });
			bed.actions.updateCommon(element, { fillerMovable: true });

			const area = geometry().toRect(element.common.movableArea ?? element.box);

			expect(PageGeometry.contains(area, rectOf(element))).toBe(true);
			expect(area.x).toBeCloseTo(20);
			expect(area.y).toBeCloseTo(20);
		});

		it('leaves an area that already holds the element alone', () => {
			const element = movable({ x: 25, y: 25, width: 40, height: 10 });
			const area = element.common.movableArea;

			bed.actions.updateCommon(element, { fillerMovable: false });
			bed.actions.updateCommon(element, { fillerMovable: true });

			expect(element.common.movableArea).toEqual(area);
		});
	});
});
