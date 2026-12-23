import { DOCUMENT } from '@angular/common';
import {
	Component,
	DestroyRef,
	effect,
	ElementRef,
	inject,
	input,
	output,
	signal,
	untracked,
	viewChild,
} from '@angular/core';
import { TranslatePipe } from '../../../i18n/pipes/translate.pipe';
import { FOCUSABLE_SELECTOR } from '../../data/focusable-selector.data';
import { IPoint } from '../../interfaces/point.interface';
import { IconButtonComponent } from '../icon-button/icon-button.component';

/**
 * A small panel next to an anchor, on the browser's popover top layer, so a scaled or
 * clipped ancestor can't scale it or cut it off. It isn't modal: the page stays visible
 * and usable around it. The parent owns `open`; the popover emits `closed` on Escape,
 * its close button, or a press outside it and its anchor. Focus moves into it when it
 * opens and, when it closes from inside, back to the anchor it opened from, even if the
 * parent clears `anchor` as it closes it. Buttons for the footer go in an element with
 * the `popover-actions` attribute.
 */
@Component({
	selector: 'doc-popover',
	imports: [IconButtonComponent, TranslatePipe],
	templateUrl: './popover.component.html',
	styleUrl: './popover.component.scss',
})
export class PopoverComponent {
	/** Space between the anchor and the popover. */
	static readonly GAP_PX = 8;
	/** Space the popover keeps from the edges of the screen. */
	static readonly MARGIN_PX = 8;

	private static nextId = 0;

	readonly open = input.required<boolean>();
	readonly heading = input.required<string>();
	/** What the popover opens next to: usually the button that opened it. */
	readonly anchor = input<HTMLElement | null>(null);
	readonly closed = output<void>();

	protected readonly headingId = `doc-popover-${PopoverComponent.nextId++}`;
	/** Top-left corner on the screen, in CSS pixels. */
	protected readonly position = signal<IPoint>({ x: 0, y: 0 });

	private readonly document = inject(DOCUMENT);
	private readonly surface = viewChild.required<ElementRef<HTMLElement>>('surface');
	private shown = false;
	/** The anchor when the popover opened, which gets focus back when it closes. */
	private openedFrom: HTMLElement | null = null;
	/** Whether Escape or the close button asked to close it, so focus was inside. */
	private askedFromInside = false;

	constructor() {
		effect(() => {
			const open = this.open();

			this.anchor();
			untracked(() => this.sync(open));
		});

		const view = this.document.defaultView;
		const onPointerDown = (event: PointerEvent): void => this.onPointerDown(event);
		const onResize = (): void => this.place();

		this.document.addEventListener('pointerdown', onPointerDown, true);
		view?.addEventListener('resize', onResize);
		inject(DestroyRef).onDestroy(() => {
			this.document.removeEventListener('pointerdown', onPointerDown, true);
			view?.removeEventListener('resize', onResize);
		});
	}

	protected onEscape(event: Event): void {
		event.preventDefault();
		this.askToClose();
	}

	protected askToClose(): void {
		this.askedFromInside = true;
		this.closed.emit();
	}

	private sync(open: boolean): void {
		const surface = this.surface().nativeElement;

		if (open && !this.shown) {
			surface.showPopover();
			this.shown = true;
			this.openedFrom = this.anchor();
			this.place();
			(surface.querySelector<HTMLElement>(FOCUSABLE_SELECTOR) ?? surface).focus();

			return;
		}

		if (open) {
			this.place();

			return;
		}

		if (this.shown) {
			const active = this.document.activeElement;
			// Content the parent removes as it closes the popover takes focus with it, so
			// after a close from inside, focus that fell back to the page counts as inside.
			const lost = active === null || active === this.document.body;
			const hadFocus = surface.contains(active) || (this.askedFromInside && lost);
			const openedFrom = this.openedFrom;

			surface.hidePopover();
			this.shown = false;
			this.openedFrom = null;
			this.askedFromInside = false;

			if (hadFocus) {
				openedFrom?.focus();
			}
		}
	}

	/** Below the anchor, or above it when there's no room below, always on screen. */
	private place(): void {
		const anchor = this.anchor();
		const view = this.document.defaultView;

		if (!this.shown || !anchor || !view) {
			return;
		}

		const gap = PopoverComponent.GAP_PX;
		const margin = PopoverComponent.MARGIN_PX;
		const from = anchor.getBoundingClientRect();
		const size = this.surface().nativeElement.getBoundingClientRect();
		let y = from.bottom + gap;

		if (y + size.height > view.innerHeight - margin && from.top - gap - size.height >= margin) {
			y = from.top - gap - size.height;
		}

		this.position.set({
			x: PopoverComponent.clamp(from.left, margin, view.innerWidth - size.width - margin),
			y: PopoverComponent.clamp(y, margin, view.innerHeight - size.height - margin),
		});
	}

	private onPointerDown(event: PointerEvent): void {
		const target = event.target;

		if (!this.shown || !(target instanceof Node)) {
			return;
		}

		if (this.surface().nativeElement.contains(target) || this.anchor()?.contains(target)) {
			return;
		}

		this.closed.emit();
	}

	/** `value` kept between `min` and `max`; `min` wins when they cross. */
	private static clamp(value: number, min: number, max: number): number {
		return Math.max(min, Math.min(value, max));
	}
}
