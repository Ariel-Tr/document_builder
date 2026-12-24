import { inject, Injectable } from '@angular/core';
import { BoundFieldElement, DateElement, DocumentInputError } from 'document-builder/core';
import { TranslationService } from '../../i18n/services/translation.service';
import { FillerOverlayService } from './filler-overlay.service';
import { FillerSessionService } from './filler-session.service';

/**
 * Reading and writing the filler's text and dates, shared by the inputs on the page and
 * the ones in the bottom sheet.
 */
@Injectable()
export class FillerInputService {
	private readonly session = inject(FillerSessionService);
	private readonly overlay = inject(FillerOverlayService);
	private readonly translation = inject(TranslationService);

	/** The text an editable field's input shows: the filler's text, or the data value. */
	text(element: BoundFieldElement): string {
		const input = this.session.input(element.id);

		if (input?.kind === 'text') {
			return input.value;
		}

		const context = this.session.context();

		return context.formatter.toText(context.resolver.resolve(element.props.path));
	}

	/** Keeps `value`, even an empty one: clearing a field leaves it without a value. */
	setText(element: BoundFieldElement, value: string): void {
		this.session.setInput(element, { kind: 'text', value });
	}

	/** The filler's date as `YYYY-MM-DD`, or an empty string. */
	date(element: DateElement): string {
		const input = this.session.input(element.id);

		if (input?.kind === 'date') {
			return input.value;
		}

		return '';
	}

	/**
	 * An empty `value` clears the date. So does one the document refuses, such as a
	 * five-digit year, which some browsers' date inputs accept; a notice says why until a
	 * date is set or cleared.
	 */
	setDate(element: DateElement, value: string): void {
		const refused = this.translation.translate('filler.date.invalid');

		this.overlay.notices.update((notices) => notices.filter((notice) => notice !== refused));

		if (value === '') {
			this.session.clearInput(element.id);

			return;
		}

		try {
			this.session.setInput(element, { kind: 'date', value });
		} catch (error) {
			if (!(error instanceof DocumentInputError)) {
				throw error;
			}

			this.session.clearInput(element.id);
			this.overlay.notices.update((notices) => [...notices, refused]);
		}
	}
}
