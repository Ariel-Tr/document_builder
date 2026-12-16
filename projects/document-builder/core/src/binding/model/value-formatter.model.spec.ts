import { ValueFormatter } from './value-formatter.model';

describe('ValueFormatter', () => {
	const formatter = new ValueFormatter('en-GB');
	const date = new Date(2026, 0, 5);

	it('formats numbers with or without fixed decimals', () => {
		expect(formatter.formatNumber(1234.5, null)).toBe('1,234.5');
		expect(formatter.formatNumber(1234.5, 2)).toBe('1,234.50');
		expect(formatter.formatNumber(1234.5, 0)).toBe('1,235');
	});

	it('formats currency, falling back to number and code for unknown codes', () => {
		expect(formatter.formatCurrency(1234.5, 'GBP', null)).toBe('£1,234.50');
		expect(formatter.formatCurrency(1234.5, 'not-a-code', 1)).toBe('1,234.5 not-a-code');
	});

	it('turns numeric strings into numbers', () => {
		expect(formatter.toNumber('12.5')).toBe(12.5);
		expect(formatter.toNumber(' ')).toBeNull();
		expect(formatter.toNumber('abc')).toBeNull();
		expect(formatter.toNumber(Number.POSITIVE_INFINITY)).toBeNull();
	});

	it('formats dates with patterns and quoted literals', () => {
		expect(formatter.formatDate(date, 'dd/MM/yyyy')).toBe('05/01/2026');
		expect(formatter.formatDate(date, 'd M yy')).toBe('5 1 26');
		expect(formatter.formatDate(date, "EEEE d MMMM yyyy 'at' MMM")).toBe(
			'Monday 5 January 2026 at Jan',
		);
		expect(formatter.formatDate(date, 'EEE')).toBe('Mon');
	});

	it('uses the locale for names', () => {
		expect(new ValueFormatter('de-DE').formatDate(date, 'MMMM')).toBe('Januar');
	});
});
