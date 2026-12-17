import { DateValue } from './date-value.model';

describe('DateValue', () => {
	it('reads YYYY-MM-DD as a local date', () => {
		const date = DateValue.parse('2026-02-28');

		expect(date?.getFullYear()).toBe(2026);
		expect(date?.getMonth()).toBe(1);
		expect(date?.getDate()).toBe(28);
		expect(DateValue.toIsoDate(date ?? new Date(0))).toBe('2026-02-28');
	});

	it('rejects impossible calendar dates', () => {
		expect(DateValue.parse('2026-02-30')).toBeNull();
		expect(DateValue.parse('2026-13-01')).toBeNull();
	});

	it('reads timestamps and epoch milliseconds', () => {
		expect(DateValue.parse('2026-12-16T10:00:00Z')?.toISOString()).toBe(
			'2026-12-16T10:00:00.000Z',
		);
		expect(DateValue.parse(0)?.toISOString()).toBe('1970-01-01T00:00:00.000Z');
	});

	it('returns null for anything else', () => {
		expect(DateValue.parse('soon')).toBeNull();
		expect(DateValue.parse('')).toBeNull();
		expect(DateValue.parse(true)).toBeNull();
		expect(DateValue.parse(undefined)).toBeNull();
	});
});
