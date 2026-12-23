import { inject, Injectable } from '@angular/core';
import { BoundFieldElement, DateElement } from 'document-builder/core';
import { FillerSessionService } from './filler-session.service';

/**
 * Reading and writing the filler's text and dates, shared by the inputs on the page and
 * the ones in the bottom sheet.
 */
@Injectable()
export class FillerInputService {
	private readonly session = inject(FillerSessionService);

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

	/** An empty `value` clears the date. */
	setDate(element: DateElement, value: string): void {
		if (value === '') {
			this.session.clearInput(element.id);
		} else {
			this.session.setInput(element, { kind: 'date', value });
		}
	}
}
