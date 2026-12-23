import { Directive, effect, ElementRef, input, output, viewChild } from '@angular/core';

/**
 * Base class of the modal surfaces built on the browser's `<dialog>`, so focus, Escape
 * and the backdrop work natively. The parent owns `open`; the surface emits `closed`
 * when the user closes it. A subclass's template names its `<dialog>` `#dialog`, labels
 * it with `headingId` and binds `onCancel` and `onClick`.
 */
@Directive()
export abstract class ModalDirective {
	private static nextId = 0;

	readonly open = input.required<boolean>();
	readonly heading = input.required<string>();
	readonly closed = output<void>();

	protected readonly headingId = `doc-modal-${ModalDirective.nextId++}`;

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
