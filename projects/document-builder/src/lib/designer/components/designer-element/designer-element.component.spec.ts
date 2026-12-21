import { ComponentFixture } from '@angular/core/testing';
import { DocumentElement } from 'document-builder/core';
import { BrowserStubs } from '../../../testing/model/browser-stubs.model';
import { DesignerTestBed } from '../../../testing/model/designer-test-bed.model';
import { IGestureStart } from '../../interfaces/gesture-start.interface';
import { DesignerElementComponent } from './designer-element.component';

describe('DesignerElementComponent', () => {
	let bed: DesignerTestBed;
	let fixture: ComponentFixture<DesignerElementComponent>;
	let host: HTMLElement;
	let element: DocumentElement;
	let gestures: IGestureStart[];

	beforeAll(() => {
		BrowserStubs.install();
	});

	async function render(
		type: string,
		inputs: Readonly<Record<string, unknown>> = {},
	): Promise<void> {
		bed = await DesignerTestBed.create();
		const added = bed.actions.addElement(type);

		if (!added) {
			throw new Error('Expected an element.');
		}

		element = added;
		bed.editor.seal();
		bed.selection.revealDone();
		fixture = await bed.render(DesignerElementComponent, {
			element,
			common: element.common,
			props: element.props,
			context: bed.schema.context(),
			...inputs,
		});
		host = fixture.nativeElement;
		gestures = [];
		fixture.componentInstance.gestureStart.subscribe((start) => gestures.push(start));
	}

	function frame(): HTMLElement {
		const found = host.querySelector<HTMLElement>('.frame');

		if (!found) {
			throw new Error('Expected the frame.');
		}

		return found;
	}

	function editor(): HTMLTextAreaElement | null {
		return host.querySelector('textarea');
	}

	async function redraw(): Promise<void> {
		fixture.componentRef.setInput('props', element.props);
		await fixture.whenStable();
	}

	function press(target: Element, init: PointerEventInit = {}): void {
		target.dispatchEvent(
			new PointerEvent('pointerdown', { bubbles: true, button: 0, ...init }),
		);
	}

	it('is a named button, and the tab stop only when the page says so', async () => {
		await render('text', { selected: true });
		bed.actions.updateCommon(element, { label: 'Title' });
		fixture.componentRef.setInput('common', element.common);
		await fixture.whenStable();

		expect(frame().getAttribute('role')).toBe('button');
		expect(frame().getAttribute('aria-label')).toBe('Text: Title');
		expect(frame().getAttribute('aria-pressed')).toBe('true');
		expect(frame().tabIndex).toBe(-1);

		fixture.componentRef.setInput('tabStop', true);
		await fixture.whenStable();

		expect(frame().tabIndex).toBe(0);
	});

	it('draws its view, or only an outline for a watermark', async () => {
		await render('watermark', { outlineOnly: true, handles: true });

		expect(host.querySelector('.view')).toBeNull();
		expect(frame().hasAttribute('tabindex')).toBe(false);
		expect(host.querySelectorAll('.handle')).toHaveLength(8);
	});

	it('starts move, resize and rotate gestures with the primary button', async () => {
		await render('rectangle', { handles: true });

		press(frame());
		press(frame(), { button: 2 });
		const corner = host.querySelector('[data-handle="nw"]');
		const rotate = host.querySelector('.rotate-handle');

		if (!corner || !rotate) {
			throw new Error('Expected the handles.');
		}

		press(corner);
		press(rotate);

		expect(gestures.map((start) => [start.kind, start.handle])).toEqual([
			['move', null],
			['resize', 'nw'],
			['rotate', null],
		]);
	});

	it('shows handles only when asked', async () => {
		await render('rectangle');

		expect(host.querySelector('.handle')).toBeNull();
	});

	it('edits text in place on double-click, saving it as one step on blur', async () => {
		await render('text', { handles: true });

		frame().dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
		await fixture.whenStable();
		const textarea = editor();

		if (!textarea) {
			throw new Error('Expected the editor.');
		}

		expect(host.querySelector('.handle')).toBeNull();

		press(textarea);
		expect(gestures).toEqual([]);

		textarea.value = 'Hello';
		textarea.dispatchEvent(new Event('blur'));
		await redraw();

		expect(element.props['text']).toBe('Hello');
		expect(editor()).toBeNull();
		expect(bed.editor.undoLabelKey()).toBe('command.updateElement');
	});

	it('opens the editor with Enter, finishes with Ctrl+Enter and cancels with Escape', async () => {
		await render('text');

		frame().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
		await fixture.whenStable();
		let textarea = editor();

		if (!textarea) {
			throw new Error('Expected the editor.');
		}

		textarea.value = 'Draft';
		textarea.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
		await fixture.whenStable();

		expect(editor()).toBeNull();
		expect(element.props['text']).toBe('');

		frame().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
		await fixture.whenStable();
		textarea = editor();

		if (!textarea) {
			throw new Error('Expected the editor.');
		}

		textarea.focus();
		textarea.value = 'Final';
		textarea.dispatchEvent(
			new KeyboardEvent('keydown', { key: 'Enter', ctrlKey: true, bubbles: true }),
		);

		expect(element.props['text']).toBe('Final');
	});

	it('does not edit other element types in place', async () => {
		await render('rectangle');

		frame().dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
		await fixture.whenStable();

		expect(editor()).toBeNull();
	});

	it('hands Tab to the page', async () => {
		await render('text');
		const tabs: KeyboardEvent[] = [];
		fixture.componentInstance.tabbed.subscribe((event) => tabs.push(event));

		frame().dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));

		expect(tabs).toHaveLength(1);
	});

	it('scrolls itself into view once when it is revealed', async () => {
		await render('text');
		const scroll = vi.spyOn(frame(), 'scrollIntoView');

		bed.selection.reveal(element.id);
		await fixture.whenStable();

		expect(scroll).toHaveBeenCalledTimes(1);
		expect(bed.selection.revealed()).toBeNull();
	});
});
