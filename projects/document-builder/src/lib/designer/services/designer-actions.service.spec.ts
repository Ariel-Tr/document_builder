import { DocumentElement } from 'document-builder/core';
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
