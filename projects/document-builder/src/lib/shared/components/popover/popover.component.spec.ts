import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideDocumentBuilder } from '../../../config/provide-document-builder';
import { BrowserStubs } from '../../../testing/model/browser-stubs.model';
import { PopoverComponent } from './popover.component';

@Component({
	imports: [PopoverComponent],
	template: `
		<button #anchor type="button" class="anchor">Move</button>
		<doc-popover
			heading="Move Note"
			[open]="open()"
			[anchor]="anchorOf(anchor)"
			(closed)="closes = closes + 1"
		>
			<button type="button" class="inside">Up</button>
			@if (open()) {
				<button type="button" class="transient">Wider</button>
			}
		</doc-popover>
		<button type="button" class="outside">Elsewhere</button>
	`,
})
class PopoverHostComponent {
	readonly open = signal(false);
	/** Whether the anchor is passed in; a parent may clear it as it closes the popover. */
	readonly anchored = signal(true);
	closes = 0;

	anchorOf(anchor: HTMLElement): HTMLElement | null {
		if (this.anchored()) {
			return anchor;
		}

		return null;
	}
}

describe('PopoverComponent', () => {
	let fixture: ComponentFixture<PopoverHostComponent>;
	let root: HTMLElement;
	let surface: HTMLElement;

	beforeAll(() => {
		BrowserStubs.install();
	});

	beforeEach(async () => {
		TestBed.configureTestingModule({ providers: [provideDocumentBuilder()] });
		fixture = TestBed.createComponent(PopoverHostComponent);
		root = fixture.nativeElement;
		await fixture.whenStable();

		const found = root.querySelector<HTMLElement>('[popover]');

		if (!found) {
			throw new Error('Expected the popover.');
		}

		surface = found;
		vi.spyOn(surface, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 200, 120));
	});

	function find(selector: string): HTMLElement {
		const found = root.querySelector<HTMLElement>(selector);

		if (!found) {
			throw new Error(`Expected ${selector}.`);
		}

		return found;
	}

	async function openAt(anchor: DOMRect): Promise<void> {
		vi.spyOn(find('.anchor'), 'getBoundingClientRect').mockReturnValue(anchor);
		fixture.componentInstance.open.set(true);
		await fixture.whenStable();
	}

	it('opens below its anchor, named by its heading, with focus inside', async () => {
		const show = vi.spyOn(surface, 'showPopover');

		await openAt(new DOMRect(100, 40, 30, 20));

		expect(show).toHaveBeenCalledOnce();
		expect(surface.style.left).toBe('100px');
		expect(surface.style.top).toBe(`${60 + PopoverComponent.GAP_PX}px`);
		expect(surface.getAttribute('role')).toBe('dialog');
		expect(find('h2').id).toBe(surface.getAttribute('aria-labelledby'));
		expect(find('h2').textContent).toBe('Move Note');
		expect(surface.contains(document.activeElement)).toBe(true);
	});

	it('opens above its anchor when there is no room below, and stays on screen', async () => {
		await openAt(new DOMRect(innerWidth - 50, innerHeight - 60, 30, 20));

		expect(surface.style.top).toBe(`${innerHeight - 60 - PopoverComponent.GAP_PX - 120}px`);
		expect(surface.style.left).toBe(`${innerWidth - 200 - PopoverComponent.MARGIN_PX}px`);
	});

	it('asks to close on Escape, the close button or a press outside, but not inside', async () => {
		await openAt(new DOMRect(100, 40, 30, 20));

		const escape = new KeyboardEvent('keydown', {
			key: 'Escape',
			bubbles: true,
			cancelable: true,
		});

		find('.inside').dispatchEvent(escape);
		find('header button').click();
		find('.outside').dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
		find('.inside').dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
		find('.anchor').dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));

		expect(escape.defaultPrevented).toBe(true);
		expect(fixture.componentInstance.closes).toBe(3);
	});

	it('gives focus back to its anchor when it closes from inside', async () => {
		const hide = vi.spyOn(surface, 'hidePopover');

		await openAt(new DOMRect(100, 40, 30, 20));
		find('.inside').focus();
		fixture.componentInstance.open.set(false);
		await fixture.whenStable();

		expect(hide).toHaveBeenCalledOnce();
		expect(document.activeElement).toBe(find('.anchor'));
	});

	it('gives focus back to the anchor it opened from, even when the anchor is cleared', async () => {
		await openAt(new DOMRect(100, 40, 30, 20));
		find('.inside').focus();
		fixture.componentInstance.open.set(false);
		fixture.componentInstance.anchored.set(false);
		await fixture.whenStable();

		expect(document.activeElement).toBe(find('.anchor'));
	});

	it('gives focus back after Escape even when the focused content goes as it closes', async () => {
		await openAt(new DOMRect(100, 40, 30, 20));
		find('.transient').focus();
		find('.transient').dispatchEvent(
			new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
		);
		fixture.componentInstance.open.set(false);
		await fixture.whenStable();

		expect(root.querySelector('.transient')).toBeNull();
		expect(document.activeElement).toBe(find('.anchor'));
	});

	it('leaves focus where it is when it closes from elsewhere', async () => {
		await openAt(new DOMRect(100, 40, 30, 20));
		find('.outside').focus();
		fixture.componentInstance.open.set(false);
		await fixture.whenStable();

		expect(document.activeElement).toBe(find('.outside'));
	});

	it('ignores presses while closed', () => {
		find('.outside').dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));

		expect(fixture.componentInstance.closes).toBe(0);
	});
});
