/**
 * Formats dates with a pattern such as `dd/MM/yyyy` or `EEEE d MMMM yyyy`.
 *
 * Tokens: `d` `dd` day, `M` `MM` month number, `MMM` `MMMM` month name,
 * `yy` `yyyy` year, `EEE` `EEEE` weekday name. Text in single quotes is printed as-is
 * (`'at'`); any other character is printed unchanged. Names follow the locale.
 */
export class DatePattern {
	private static readonly TOKENS = /yyyy|yy|MMMM|MMM|MM|M|dd|d|EEEE|EEE|'[^']*'|[\s\S]/g;

	constructor(readonly pattern: string) {}

	format(date: Date, locale: string): string {
		return this.pattern.replace(DatePattern.TOKENS, (token) =>
			DatePattern.formatToken(token, date, locale),
		);
	}

	private static formatToken(token: string, date: Date, locale: string): string {
		switch (token) {
			case 'yyyy':
				return String(date.getFullYear()).padStart(4, '0');
			case 'yy':
				return String(date.getFullYear() % 100).padStart(2, '0');
			case 'MMMM':
				return new Intl.DateTimeFormat(locale, { month: 'long' }).format(date);
			case 'MMM':
				return new Intl.DateTimeFormat(locale, { month: 'short' }).format(date);
			case 'MM':
				return String(date.getMonth() + 1).padStart(2, '0');
			case 'M':
				return String(date.getMonth() + 1);
			case 'dd':
				return String(date.getDate()).padStart(2, '0');
			case 'd':
				return String(date.getDate());
			case 'EEEE':
				return new Intl.DateTimeFormat(locale, { weekday: 'long' }).format(date);
			case 'EEE':
				return new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(date);
			default:
				return DatePattern.literal(token);
		}
	}

	private static literal(token: string): string {
		if (token.length > 1 && token.startsWith("'")) {
			return token.slice(1, -1);
		}

		return token;
	}
}
