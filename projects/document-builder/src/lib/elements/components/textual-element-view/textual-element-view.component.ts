import { Component, computed, inject } from '@angular/core';
import {
	BoundFieldElement,
	DateElement,
	ElementProps,
	IDisplayValue,
	TextElement,
	TextStyleProps,
	TextualElement,
} from 'document-builder/core';
import { TranslationService } from '../../../i18n/services/translation.service';
import { ElementViewDirective } from '../../directives/element-view.directive';
import { ElementCss } from '../../model/element-css.model';

type TextualProps = ElementProps & TextStyleProps;

/** Draws text, data field and date elements. */
@Component({
	selector: 'doc-textual-element-view',
	templateUrl: './textual-element-view.component.html',
	styleUrl: './textual-element-view.component.scss',
})
export class TextualElementViewComponent extends ElementViewDirective<
	TextualProps,
	TextualElement<TextualProps>
> {
	private readonly translation = inject(TranslationService);

	protected readonly display = computed<IDisplayValue>(() => {
		const props = this.props();
		const display = this.displayValue();

		// The designer needs something visible where the filler would see nothing.
		if (this.mode() !== 'design' || display.text !== '') {
			return display;
		}

		const path = props['path'];

		if (typeof path === 'string' && path !== '') {
			return { text: `{{${path}}}`, isPlaceholder: true };
		}

		return {
			text: this.translation.translate(`element.${this.element().type}`),
			isPlaceholder: true,
		};
	});

	protected readonly style = computed(() => ElementCss.text(this.props(), this.common().color));

	/** Reads `element()`, `context()` and `value()`; callers read `props()`. */
	private displayValue(): IDisplayValue {
		const element = this.element();
		const context = this.context();
		const value = this.value();
		let input: string | null = null;

		if (value?.kind === 'text' || value?.kind === 'date') {
			input = value.value;
		}

		if (element instanceof TextElement) {
			return { text: element.displayText(context), isPlaceholder: false };
		}

		if (element instanceof BoundFieldElement || element instanceof DateElement) {
			return element.displayValue(context, input);
		}

		return { text: '', isPlaceholder: true };
	}
}
