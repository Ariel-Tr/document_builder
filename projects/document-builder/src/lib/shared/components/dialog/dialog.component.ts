import { Component } from '@angular/core';
import { TranslatePipe } from '../../../i18n/pipes/translate.pipe';
import { ModalDirective } from '../../directives/modal.directive';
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
export class DialogComponent extends ModalDirective {}
