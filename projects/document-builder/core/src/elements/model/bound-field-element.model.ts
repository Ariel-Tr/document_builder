import { JsonValue } from '../../shared/types/json-value.type';
import { IDisplayValue } from '../interfaces/display-value.interface';
import { IValueContext } from '../interfaces/value-context.interface';
import { BoundFieldElementProps } from '../types/bound-field-element-props.type';
import { ElementInput } from '../types/element-input.type';
import { ElementInputKind } from '../types/element-input-kind.type';
import { TextualElement } from './textual-element.model';

/** Shows one value from the data, formatted as text, a number or currency. */
export class BoundFieldElement extends TextualElement<BoundFieldElementProps> {
	inputKind(): ElementInputKind | null {
		if (this.props.editable) {
			return 'text';
		}

		return null;
	}

	override boundPaths(): readonly string[] {
		if (this.props.path === '') {
			return [];
		}

		return [this.props.path];
	}

	/** Filled when there is something to show: the filler's text or a data value. */
	override hasValue(input: ElementInput | null, context: IValueContext): boolean {
		let text: string | null = null;

		if (input?.kind === 'text') {
			text = input.value;
		}

		return !this.displayValue(context, text).isPlaceholder;
	}

	/** `input` is the filler's text for an editable field; it replaces the data value. */
	displayValue(context: IValueContext, input: string | null = null): IDisplayValue {
		const value = this.currentValue(context, input);

		if (value === undefined || value === null || value === '') {
			return { text: this.props.placeholder, isPlaceholder: true };
		}

		const text = `${this.props.prefix}${this.format(value, context)}${this.props.suffix}`;

		return { text, isPlaceholder: false };
	}

	private currentValue(context: IValueContext, input: string | null): JsonValue | undefined {
		if (this.props.editable && input !== null) {
			return input;
		}

		return context.resolver.resolve(this.props.path);
	}

	private format(value: JsonValue, context: IValueContext): string {
		const formatter = context.formatter;
		const number = formatter.toNumber(value);

		if (this.props.format === 'text' || number === null) {
			return formatter.toText(value);
		}

		const decimals = this.decimals();

		if (this.props.format === 'currency' && this.props.currency !== '') {
			return formatter.formatCurrency(number, this.props.currency, decimals);
		}

		return formatter.formatNumber(number, decimals);
	}

	private decimals(): number | null {
		if (this.props.decimals < 0) {
			return null;
		}

		return this.props.decimals;
	}
}
