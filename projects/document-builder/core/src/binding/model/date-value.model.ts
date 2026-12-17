import { JsonValue } from '../../shared/types/json-value.type';

/** Turns stored date values into `Date`s and back. */
export class DateValue {
	private static readonly ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

	/**
	 * A `Date` from `YYYY-MM-DD` (read as a local date, so it never shifts a day),
	 * a full ISO timestamp or epoch milliseconds. `null` when the value isn't a date.
	 */
	static parse(value: JsonValue | undefined): Date | null {
		if (typeof value === 'number' && Number.isFinite(value)) {
			return new Date(value);
		}

		if (typeof value !== 'string' || value.trim() === '') {
			return null;
		}

		const isoDate = DateValue.ISO_DATE.exec(value);

		if (isoDate) {
			return DateValue.fromParts(Number(isoDate[1]), Number(isoDate[2]), Number(isoDate[3]));
		}

		const timestamp = Date.parse(value);

		if (Number.isNaN(timestamp)) {
			return null;
		}

		return new Date(timestamp);
	}

	/** `YYYY-MM-DD` for the local date of `date`. */
	static toIsoDate(date: Date): string {
		const year = String(date.getFullYear()).padStart(4, '0');
		const month = String(date.getMonth() + 1).padStart(2, '0');
		const day = String(date.getDate()).padStart(2, '0');

		return `${year}-${month}-${day}`;
	}

	private static fromParts(year: number, month: number, day: number): Date | null {
		const date = new Date(year, month - 1, day);

		if (
			date.getFullYear() !== year ||
			date.getMonth() !== month - 1 ||
			date.getDate() !== day
		) {
			return null;
		}

		return date;
	}
}
