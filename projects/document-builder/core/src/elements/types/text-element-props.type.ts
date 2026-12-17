import { TextStyleProps } from './text-style-props.type';

export type TextElementProps = TextStyleProps & {
	/** May contain `{{path}}` tokens. */
	readonly text: string;
};
