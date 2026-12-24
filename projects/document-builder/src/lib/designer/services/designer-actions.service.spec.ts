import { TestBed } from '@angular/core/testing';
import { DocumentElement } from 'document-builder/core';
import { ElementCatalogService } from '../../elements/services/element-catalog.service';
import { DesignerTestBed } from '../../testing/model/designer-test-bed.model';
import { IRect } from '../../shared/interfaces/rect.interface';
import { PageGeometry } from '../../shared/model/page-geometry.model';

describe('DesignerActionsService', () => {
	let bed: DesignerTestBed;

	/** Where `textAt()` puts most test elements, in mm. */
	const RECT: IRect = { x: 30, y: 40, width: 50, height: 10 };

	beforeEach(async () => {
		bed = await DesignerTestBed.create();
	});

	function geometry(): PageGeometry {
		return PageGeometry.of(bed.page());
	}

	function rectOf(element: DocumentElement | null): IRect {
		if (!element) {
			throw new Error('Expected an element.');
		}

		return geometry().toRect(element.box);
	}

	/** Stored boxes are rounded percentages, so millimetres are compared to 3 places. */
	function expectRect(element: DocumentElement | null, expected: Partial<IRect>): void {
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
			expectRect(field, { y: MARGIN + rectOf(first).height + GAP });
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

	describe('dropping', () => {
		it('centres a dropped element on the drop point of the given page', () => {
			bed.actions.addPage();
			const element = bed.actions.addElement('text', bed.page(0).id, { x: 100, y: 100 });

			expect(bed.editor.pageOf(element?.id ?? '')).toBe(bed.page(0).id);
			expect(rectOf(element).x + rectOf(element).width / 2).toBeCloseTo(100, 3);
		});

		it('snaps a dropped element to the grid while snapping is on', () => {
			bed.viewport.snap.set(true);
			const element = bed.actions.addElement('text', null, { x: 101, y: 101 });
			const rect = rectOf(element);
			const offGrid = (value: number): number => Math.abs(value - Math.round(value / 5) * 5);

			expect(offGrid(rect.x)).toBeLessThan(0.001);
			expect(offGrid(rect.y)).toBeLessThan(0.001);
		});

		it('selects the new element and asks for it to be scrolled into view', () => {
			const element = bed.actions.addElement('text');

			expect(bed.selection.ids()).toEqual([element?.id]);
			expect(bed.selection.revealed()).toBe(element?.id);
		});
	});

	describe('editing the selection', () => {
		it('deletes every selected element and watermark in one undo step', () => {
			const before = bed.snapshot();
			const text = textAt(RECT);
			const watermark = bed.actions.addElement('watermark');
			bed.editor.seal();
			const added = bed.snapshot();

			bed.selection.set([text.id, watermark?.id ?? '']);
			bed.actions.deleteSelection();

			expect(bed.template.elements()).toHaveLength(0);
			expect(bed.template.watermarks).toHaveLength(0);
			expect(bed.selection.ids()).toEqual([]);

			bed.editor.undo();
			expect(bed.snapshot()).toBe(added);
			expect(before).not.toBe(added);
		});

		it('duplicates the selection 5 mm down and right, and selects the copies', () => {
			const original = textAt(RECT);

			bed.actions.duplicateSelection();
			const [copy] = bed.selection.elements();

			expect(copy.id).not.toBe(original.id);
			expectRect(copy, { x: RECT.x + 5, y: RECT.y + 5 });
			expect(bed.page().elements.indexOf(copy)).toBe(
				bed.page().elements.indexOf(original) + 1,
			);
		});

		it('moves elements one step forward or back in the stacking order', () => {
			const bottom = textAt(RECT);
			const top = textAt(RECT);

			bed.selection.select(bottom.id);
			bed.actions.reorder(1);
			expect(bed.page().elements).toEqual([top, bottom]);

			bed.actions.reorder(1);
			expect(bed.page().elements).toEqual([top, bottom]);

			bed.actions.reorder(-1);
			expect(bed.page().elements).toEqual([bottom, top]);
		});

		it('nudges the selection and stops at the page edge', () => {
			const element = textAt(RECT);

			bed.actions.nudge(1, 5);
			expectRect(element, { x: RECT.x + 1, y: RECT.y + 5 });

			bed.actions.nudge(-500, 0);
			expectRect(element, { x: 0 });
		});

		it('merges repeated nudges into one undo step until sealed', () => {
			const element = textAt(RECT);
			bed.editor.seal();

			bed.actions.nudge(1, 0);
			bed.actions.nudge(1, 0);
			bed.actions.seal();
			bed.editor.undo();

			expectRect(element, { x: RECT.x });
		});

		it('resizes the selection from its top-left corner, not below the minimum size', () => {
			const element = textAt(RECT);

			bed.actions.resizeBy(5, 5);
			expectRect(element, { x: RECT.x, width: RECT.width + 5, height: RECT.height + 5 });

			bed.actions.resizeBy(-500, -500);
			expectRect(element, { width: 2, height: 2 });
		});

		it('applies a pointer gesture to boxes, or to movable areas', () => {
			const element = textAt(RECT);
			const box = geometry().toBox({ ...RECT, x: 60 });

			bed.actions.applyInteraction(
				{ changes: [{ id: element.id, box, rotation: 30 }], guides: [] },
				'g',
			);
			expectRect(element, { x: 60 });
			expect(element.common.rotation).toBe(30);

			bed.actions.applyInteraction(
				{ changes: [{ id: element.id, box }], guides: [] },
				'g',
				true,
			);
			expect(element.common.movableArea).toEqual(box.toJSON());
		});

		it('changes common state and props', () => {
			const element = textAt(RECT);

			bed.actions.updateCommon(element, { opacity: 0.5, label: 'Title' });
			bed.actions.updateProps(element, { text: 'Hello' });

			expect(element.common).toMatchObject({ opacity: 0.5, label: 'Title' });
			expect(element.props['text']).toBe('Hello');
		});

		it('keeps position and size typed in the panel on the page', () => {
			const element = textAt(RECT);

			bed.actions.updateRect(element, { x: 500, width: 50 });

			expectRect(element, { x: 210 - 50, width: 50 });
		});
	});

	describe('pages and template', () => {
		it('adds a page of the same size after a page, or at the end', () => {
			bed.actions.updatePage(bed.page().id, { orientation: 'landscape' });
			bed.actions.addPage();
			bed.actions.addPage(bed.page(0).id);

			expect(bed.template.pages).toHaveLength(3);
			expect(bed.page(1).orientation).toBe('landscape');
			expect(bed.selection.activePageId()).toBe(bed.page(1).id);
		});

		it('adds no page past the page limit', () => {
			bed.actions.updateTemplate({ pageLimit: 1 });
			bed.actions.addPage();

			expect(bed.template.pages).toHaveLength(1);
		});

		it('removes a page but never the last one', () => {
			bed.actions.addPage();
			bed.actions.removePage(bed.page(1).id);
			bed.actions.removePage(bed.page(0).id);

			expect(bed.template.pages).toHaveLength(1);
		});

		it('moves a page up or down, not past the ends', () => {
			bed.actions.addPage();
			const [first, second] = bed.template.pages;

			bed.actions.movePage(first.id, 1);
			expect(bed.template.pages).toEqual([second, first]);

			bed.actions.movePage(first.id, 1);
			expect(bed.template.pages).toEqual([second, first]);
		});

		it('changes page and template settings', () => {
			bed.actions.updatePage(bed.page().id, { format: 'letter' });
			bed.actions.updateTemplate({ name: 'Invoice', pageLimit: 3 });

			expect(bed.page().format).toBe('letter');
			expect(bed.template.name).toBe('Invoice');
			expect(bed.editor.pageLimit()).toBe(3);
		});
	});

	describe('Generate from data', () => {
		const FIELDS = [
			{ path: 'client.name', label: 'Name', type: 'text' },
			{ path: 'invoice.date', label: 'Date', type: 'date' },
			{ path: 'logo', label: 'Logo', type: 'imageUrl' },
		] as const;

		beforeEach(() => {
			bed.schema.fields.set(FIELDS);
		});

		it('places a label and a value for each field, below the lowest element, as one step', () => {
			textAt({ x: 20, y: 20, width: 40, height: 10 });
			bed.editor.seal();
			const before = bed.snapshot();

			const result = bed.actions.generateFromData();
			const added = bed.page().elements.slice(1);

			expect(result).toEqual({ added: 3, skipped: [] });
			expect(added.map((element) => element.type)).toEqual([
				'text',
				'boundField',
				'text',
				'date',
				'text',
				'image',
			]);
			expect(Math.min(...added.map((element) => rectOf(element).y))).toBeGreaterThanOrEqual(
				30,
			);
			expect(bed.editor.undoLabelKey()).toBe('command.generateFromData');

			bed.editor.undo();
			expect(bed.snapshot()).toBe(before);
		});

		it('skips fields already on the template', () => {
			bed.actions.addField(FIELDS[0]);

			expect(bed.actions.generateFromData().added).toBe(2);
		});

		it('adds pages as needed, and lists the fields the page limit leaves out', () => {
			const many = Array.from({ length: 80 }, (_, index) => ({
				path: `field${index}`,
				label: `Field ${index}`,
				type: 'text' as const,
			}));
			bed.schema.fields.set(many);
			bed.actions.updateTemplate({ pageLimit: 2 });

			const result = bed.actions.generateFromData();

			expect(bed.template.pages).toHaveLength(2);
			expect(result.added + result.skipped.length).toBe(80);
			expect(result.skipped.length).toBeGreaterThan(0);
		});
	});
});
