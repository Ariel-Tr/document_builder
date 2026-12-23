import { DatePattern } from './date-pattern.model';

describe('DatePattern', () => {
	// A Monday.
	const date = new Date(2026, 2, 2);

	it('formats day, month and year numbers, with and without leading zeros', () => {
		expect(new DatePattern('d/M/yy').format(date, 'en-GB')).toBe('2/3/26');
		expect(new DatePattern('dd/MM/yyyy').format(date, 'en-GB')).toBe('02/03/2026');
	});

	it('names months and weekdays in the locale', () => {
		expect(new DatePattern('EEE d MMM').format(date, 'en-GB')).toBe('Mon 2 Mar');
		expect(new DatePattern('EEEE d MMMM yyyy').format(date, 'en-GB')).toBe(
			'Monday 2 March 2026',
		);
		expect(new DatePattern('EEEE d MMMM').format(date, 'de-DE')).toBe('Montag 2 März');
	});

	it('prints quoted text and other characters as they are', () => {
		expect(new DatePattern("'Due' d.MM, 'day' yyyy").format(date, 'en-GB')).toBe(
			'Due 2.03, day 2026',
		);
		expect(new DatePattern('').format(date, 'en-GB')).toBe('');
	});
});
