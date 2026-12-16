import { TextStyleProps } from './text-style-props.type';

export type DateElementProps = TextStyleProps & {
	/** `data` reads the date at `path`; `filler` lets the filler pick it. */
	readonly source: 'data' | 'filler';
	readonly path: string;
	/** Display pattern, for example `dd/MM/yyyy` or `d MMMM yyyy`. */
	readonly format: string;
	readonly placeholder: string;
};
