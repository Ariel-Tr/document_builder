import { Component } from '@angular/core';
import { TranslatePipe } from '../../../i18n/pipes/translate.pipe';
import { ModalDirective } from '../../directives/modal.directive';
import { IconButtonComponent } from '../icon-button/icon-button.component';

/**
 * A panel that slides up from the bottom of the screen, for one input at a time on a
 * phone. Like the dialog it is a modal `<dialog>`, so focus, Escape and the backdrop
 * work natively. The parent owns `open`; the sheet emits `closed` when the user closes
 * it. Buttons for the footer go in an element with the `sheet-actions` attribute.
 */
@Component({
	selector: 'doc-bottom-sheet',
	imports: [IconButtonComponent, TranslatePipe],
	templateUrl: './bottom-sheet.component.html',
	styleUrl: './bottom-sheet.component.scss',
})
export class BottomSheetComponent extends ModalDirective {}
