import { DesignerTestBed } from '../../testing/model/designer-test-bed.model';

describe('DesignerSelectionService', () => {
	let bed: DesignerTestBed;
	let ids: string[];

	beforeEach(async () => {
		bed = await DesignerTestBed.create();
		ids = ['text', 'rectangle', 'ellipse'].map(
			(type) => bed.actions.addElement(type)?.id ?? '',
		);
		bed.selection.clear();
	});

	it('selects one element, several, or none', () => {
		bed.selection.select(ids[0]);
		expect(bed.selection.ids()).toEqual([ids[0]]);
		expect(bed.selection.single()?.id).toBe(ids[0]);

		bed.selection.set([ids[0], ids[1]]);
		expect(bed.selection.elements().map((element) => element.id)).toEqual(ids.slice(0, 2));
		expect(bed.selection.single()).toBeNull();

		bed.selection.clear();
		expect(bed.selection.ids()).toEqual([]);
	});

	it('toggles an element in and out of the selection', () => {
		bed.selection.select(ids[0]);
		bed.selection.toggle(ids[1]);

		expect(bed.selection.has(ids[1])).toBe(true);

		bed.selection.toggle(ids[0]);

		expect(bed.selection.ids()).toEqual([ids[1]]);
	});

	it('drops elements that no longer exist, such as after undo', () => {
		bed.selection.select(ids[2]);
		bed.editor.undo();

		expect(bed.selection.ids()).toEqual([]);
		expect(bed.selection.single()).toBeNull();
	});

	it("makes a selected element's page the active page", () => {
		bed.actions.addPage();
		expect(bed.selection.activePageId()).toBe(bed.page(1).id);

		bed.selection.select(ids[0]);

		expect(bed.selection.activePageId()).toBe(bed.page(0).id);
	});

	it('falls back to the first page when the active page is gone', () => {
		bed.actions.addPage();
		bed.actions.removePage(bed.page(1).id);

		expect(bed.selection.activePageId()).toBe(bed.page(0).id);
	});

	it('asks for an element to be scrolled into view once', () => {
		bed.selection.reveal(ids[0]);
		expect(bed.selection.revealed()).toBe(ids[0]);

		bed.selection.revealDone();
		expect(bed.selection.revealed()).toBeNull();
	});
});
