import { IFieldDefinition } from 'document-builder/core';
import { DesignerShortcuts } from './designer-shortcuts.model';
import { FieldLayoutPlanner } from './field-layout-planner.model';
import { ImportedPageSize } from './imported-page-size.model';
import { PageGeometry } from './page-geometry.model';

const press = (
	key: string,
	modifiers: Partial<Record<'ctrl' | 'meta' | 'shift' | 'alt', boolean>> = {},
) => ({
	key,
	ctrlKey: modifiers.ctrl ?? false,
	metaKey: modifiers.meta ?? false,
	shiftKey: modifiers.shift ?? false,
	altKey: modifiers.alt ?? false,
});

describe('ImportedPageSize', () => {
	it('uses A4 or Letter when the image has their proportions', () => {
		expect(ImportedPageSize.fromPixels(1240, 1754)).toEqual({
			format: 'a4',
			orientation: 'portrait',
			customSize: null,
		});
		expect(ImportedPageSize.fromPixels(1754, 1240).orientation).toBe('landscape');
		expect(ImportedPageSize.fromPixels(1275, 1650).format).toBe('letter');
	});

	it('makes other shapes a custom page 210 mm wide', () => {
		expect(ImportedPageSize.fromPixels(1000, 1000)).toEqual({
			format: 'custom',
			orientation: 'portrait',
			customSize: { widthMm: 210, heightMm: 210 },
		});
		expect(ImportedPageSize.fromPixels(1600, 900).customSize).toEqual({
			widthMm: 210,
			heightMm: 118.13,
		});
	});
});

describe('FieldLayoutPlanner', () => {
	const field = (path: string, type: IFieldDefinition['type'] = 'text'): IFieldDefinition => ({
		path,
		label: path,
		type,
	});
	const planner = new FieldLayoutPlanner(new PageGeometry(210, 100));

	it('places label and value side by side, one row per field', () => {
		const [first, second] = planner.plan([field('a'), field('b')], null);

		expect(first.label).toEqual({ x: 15, y: 15, width: 63, height: 8 });
		expect(first.value).toEqual({ x: 82, y: 15, width: 113, height: 8 });
		expect(second.value.y).toBe(26);
		expect(second.page).toBe(0);
	});

	it('starts below the lowest element and moves to a new page when full', () => {
		const plan = planner.plan([field('a'), field('photo', 'imageUrl'), field('b')], 50);

		expect(plan.map((placement) => [placement.page, placement.value.y])).toEqual([
			[0, 56],
			[1, 15],
			[1, 48],
		]);
		expect(plan[1].value.height).toBe(30);
	});
});

describe('DesignerShortcuts', () => {
	it('maps command shortcuts with Ctrl or Cmd', () => {
		expect(DesignerShortcuts.resolve(press('z', { ctrl: true }))).toEqual({ kind: 'undo' });
		expect(DesignerShortcuts.resolve(press('Z', { meta: true, shift: true }))).toEqual({
			kind: 'redo',
		});
		expect(DesignerShortcuts.resolve(press('y', { ctrl: true }))).toEqual({ kind: 'redo' });
		expect(DesignerShortcuts.resolve(press('s', { meta: true }))).toEqual({ kind: 'save' });
		expect(DesignerShortcuts.resolve(press('d', { ctrl: true }))).toEqual({
			kind: 'duplicate',
		});
		expect(DesignerShortcuts.resolve(press(']', { ctrl: true }))).toEqual({ kind: 'forward' });
		expect(DesignerShortcuts.resolve(press('[', { ctrl: true }))).toEqual({ kind: 'backward' });
		expect(DesignerShortcuts.resolve(press('q', { ctrl: true }))).toBeNull();
	});

	it('nudges with arrows, resizes with Alt and takes bigger steps with Shift', () => {
		expect(DesignerShortcuts.resolve(press('ArrowLeft'))).toEqual({
			kind: 'nudge',
			dx: -1,
			dy: 0,
		});
		expect(DesignerShortcuts.resolve(press('ArrowDown', { shift: true }))).toEqual({
			kind: 'nudge',
			dx: 0,
			dy: 5,
		});
		expect(DesignerShortcuts.resolve(press('ArrowRight', { alt: true }))).toEqual({
			kind: 'resize',
			dx: 1,
			dy: 0,
		});
	});

	it('deletes and clears the selection', () => {
		expect(DesignerShortcuts.resolve(press('Backspace'))).toEqual({ kind: 'delete' });
		expect(DesignerShortcuts.resolve(press('Delete'))).toEqual({ kind: 'delete' });
		expect(DesignerShortcuts.resolve(press('Escape'))).toEqual({ kind: 'deselect' });
		expect(DesignerShortcuts.resolve(press('a'))).toBeNull();
	});
});
