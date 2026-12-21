import { DesignerShortcuts } from './designer-shortcuts.model';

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
