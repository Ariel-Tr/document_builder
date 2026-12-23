import { DESIGNER_DEFAULTS } from '../data/designer-defaults.data';
import { IKeyPress } from '../interfaces/key-press.interface';
import { DesignerShortcut } from '../types/designer-shortcut.type';

/**
 * The designer's keyboard shortcuts (DESIGN.md §8). Ctrl and Cmd both count as the
 * command key, so the same shortcuts work on every platform.
 */
export class DesignerShortcuts {
	static resolve(press: IKeyPress): DesignerShortcut | null {
		const command = press.ctrlKey || press.metaKey;
		const key = press.key.toLowerCase();

		if (command) {
			return DesignerShortcuts.withCommand(key, press.shiftKey);
		}

		if (key === 'delete' || key === 'backspace') {
			return { kind: 'delete' };
		}

		if (key === 'escape') {
			return { kind: 'deselect' };
		}

		return DesignerShortcuts.arrow(press);
	}

	private static withCommand(key: string, shift: boolean): DesignerShortcut | null {
		switch (key) {
			case 'z':
				if (shift) {
					return { kind: 'redo' };
				}

				return { kind: 'undo' };
			case 'y':
				return { kind: 'redo' };
			case 's':
				return { kind: 'save' };
			case 'd':
				return { kind: 'duplicate' };
			case ']':
				return { kind: 'forward' };
			case '[':
				return { kind: 'backward' };
			default:
				return null;
		}
	}

	/** Arrows nudge; with Alt they resize. Shift takes the larger step. */
	private static arrow(press: IKeyPress): DesignerShortcut | null {
		let step: number = DESIGNER_DEFAULTS.stepMm;
		let dx = 0;
		let dy = 0;

		if (press.shiftKey) {
			step = DESIGNER_DEFAULTS.largeStepMm;
		}

		switch (press.key) {
			case 'ArrowLeft':
				dx = -step;
				break;
			case 'ArrowRight':
				dx = step;
				break;
			case 'ArrowUp':
				dy = -step;
				break;
			case 'ArrowDown':
				dy = step;
				break;
			default:
				return null;
		}

		if (press.altKey) {
			return { kind: 'resize', dx, dy };
		}

		return { kind: 'nudge', dx, dy };
	}
}
