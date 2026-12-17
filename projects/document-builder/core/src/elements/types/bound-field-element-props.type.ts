import { TextStyleProps } from './text-style-props.type';

export type BoundFieldElementProps = TextStyleProps & {
	readonly path: string;
	/** Shown when the data has no value at `path`. */
	readonly placeholder: string;
	readonly prefix: string;
	readonly suffix: string;
	readonly format: 'text' | 'number' | 'currency';
	/** ISO 4217 code, used when `format` is `currency`. */
	readonly currency: string;
	/** Decimal places for numbers and currency. `-1` keeps the locale's default. */
	readonly decimals: number;
	/** Whether the filler may change the value. */
	readonly editable: boolean;
};
