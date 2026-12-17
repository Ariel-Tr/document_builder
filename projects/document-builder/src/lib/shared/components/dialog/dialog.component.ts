import { Component, effect, ElementRef, input, output, viewChild } from '@angular/core';
import { TranslatePipe } from '../../../i18n/pipes/translate.pipe';
import { IconButtonComponent } from '../icon-button/icon-button.component';

/**
 * A modal dialog on the browser's `<dialog>`, so focus, Escape and the backdrop work
 * natively. The parent owns `open`; the dialog emits `closed` when the user closes it.
 * Buttons for the footer go in an element with the `dialog-actions` attribute.
 */
@Component({
	selector: 'doc-dialog',
	imports: [IconButtonComponent, TranslatePipe],
	templateUrl: './dialog.component.html',
	styleUrl: './dialog.component.scss',
})
export class DialogComponent {
	private static nextId = 0;

	readonly open = input.required<boolean>();
	readonly heading = input.required<string>();
	readonly closed = output<void>();

	protected readonly headingId = `doc-dialog-${DialogComponent.nextId++}`;

	private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

	constructor() {
		effect(() => {
			const dialog = this.dialog().nativeElement;

			if (this.open() && !dialog.open) {
				dialog.showModal();
			}

			if (!this.open() && dialog.open) {
				dialog.close();
			}
		});
	}

	/** Escape fires `cancel`; the parent decides whether to close. */
	protected onCancel(event: Event): void {
		event.preventDefault();
		this.closed.emit();
	}

	/** A click on the backdrop lands on the `<dialog>` itself. */
	protected onClick(event: MouseEvent): void {
		if (event.target === this.dialog().nativeElement) {
			this.closed.emit();
		}
	}
}
