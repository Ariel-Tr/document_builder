import { Component, computed, ElementRef, inject, input, viewChild } from '@angular/core';
import {
	DocumentTemplate,
	FilledDocument,
	IValueContext,
	PrintPageLayout,
} from 'document-builder/core';
import { TranslationService } from '../../../i18n/services/translation.service';
import { PrintPageComponent } from '../print-page/print-page.component';

/**
 * Every page of a filled document, drawn for the print HTML. It is drawn off-screen in
 * the host page, in a light-mode plugin root, so the browser can say which fonts the
 * text uses before the pages are copied out.
 */
@Component({
	selector: 'doc-print-document',
	imports: [PrintPageComponent],
	host: { inert: '', 'aria-hidden': 'true' },
	templateUrl: './print-document.component.html',
	styleUrl: './print-document.component.scss',
})
export class PrintDocumentComponent {
	protected readonly translation = inject(TranslationService);

	readonly template = input.required<DocumentTemplate>();
	readonly document = input.required<FilledDocument>();
	readonly context = input.required<IValueContext>();
	readonly layout = input.required<PrintPageLayout>();

	private readonly root = viewChild.required<ElementRef<HTMLElement>>('root');

	protected readonly watermarks = computed(() => [...this.template().watermarks]);

	/** The plugin root that holds the drawn pages. */
	get pages(): HTMLElement {
		return this.root().nativeElement;
	}
}
