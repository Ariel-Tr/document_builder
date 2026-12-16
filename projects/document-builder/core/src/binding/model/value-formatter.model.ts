import { JsonValue } from '../../shared/types/json-value.type';
import { BindingResolver } from './binding-resolver.model';
import { DatePattern } from './date-pattern.model';
import { DateValue } from './date-value.model';

/** Locale-aware formatting of data values for display. */
export class ValueFormatter {
	constructor(readonly locale: string) {}

	toText(value: JsonValue | undefined): string {
		return BindingResolver.toText(value);
	}

	/** A finite number from a number or numeric string, otherwise `null`. */
	toNumber(value: JsonValue | undefined): number | null {
		if (typeof value === 'number' && Number.isFinite(value)) {
			return value;
		}

		if (typeof value === 'string' && value.trim() !== '') {
			const parsed = Number(value);

			if (Number.isFinite(parsed)) {
				return parsed;
			}
		}

		return null;
	}

	toDate(value: JsonValue | undefined): Date | null {
		return DateValue.parse(value);
	}

	/** `decimals` of `null` keeps the locale's default precision. */
	formatNumber(value: number, decimals: number | null): string {
		return new Intl.NumberFormat(this.locale, this.precision(decimals)).format(value);
	}

	/** Falls back to a plain number followed by the code when `currency` isn't a valid ISO 4217 code. */
	formatCurrency(value: number, currency: string, decimals: number | null): string {
		try {
			return new Intl.NumberFormat(this.locale, {
				...this.precision(decimals),
				style: 'currency',
				currency,
			}).format(value);
		} catch {
			return `${this.formatNumber(value, decimals)} ${currency}`.trim();
		}
	}

	formatDate(date: Date, pattern: string): string {
		return new DatePattern(pattern).format(date, this.locale);
	}

	private precision(decimals: number | null): Intl.NumberFormatOptions {
		if (decimals === null) {
			return {};
		}

		return { minimumFractionDigits: decimals, maximumFractionDigits: decimals };
	}
}
