import { JsonValue } from '../../shared/types/json-value.type';
import { IDisplayValue } from '../interfaces/display-value.interface';
import { IValueContext } from '../interfaces/value-context.interface';
import { DateElementProps } from '../types/date-element-props.type';
import { ElementInput } from '../types/element-input.type';
import { ElementInputKind } from '../types/element-input-kind.type';
import { TextualElement } from './textual-element.model';

/** A date read from the data or picked by the filler, shown with a pattern such as `dd/MM/yyyy`. */
export class DateElement extends TextualElement<DateElementProps> {
	inputKind(): ElementInputKind | null {
		if (this.props.source === 'filler') {
			return 'date';
		}

		return null;
	}

	override boundPaths(): readonly string[] {
		if (this.props.source === 'data' && this.props.path !== '') {
			return [this.props.path];
		}

		return [];
	}

	override hasValue(input: ElementInput | null, context: IValueContext): boolean {
		let value: string | null = null;

		if (input?.kind === 'date') {
			value = input.value;
		}

		return !this.displayValue(context, value).isPlaceholder;
	}

	/** `input` is the filler's date as `YYYY-MM-DD`. */
	displayValue(context: IValueContext, input: string | null = null): IDisplayValue {
		const date = context.formatter.toDate(this.currentValue(context, input));

		if (!date) {
			return { text: this.props.placeholder || this.props.format, isPlaceholder: true };
		}

		return {
			text: context.formatter.formatDate(date, this.props.format),
			isPlaceholder: false,
		};
	}

	private currentValue(context: IValueContext, input: string | null): JsonValue | undefined {
		if (this.props.source === 'filler') {
			return input ?? undefined;
		}

		return context.resolver.resolve(this.props.path);
	}
}
