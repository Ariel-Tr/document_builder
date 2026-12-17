import { TextStyleProps } from 'document-builder/core';
import { FONT_WEIGHTS } from '../data/font-weights.data';
import { TEXT_ALIGN_V } from '../data/text-align-v.data';

/**
 * Turns element props into CSS declarations for `[style]` bindings. Sizes are in points
 * and millimetres, so the page looks the same at any zoom and in print.
 */
export class ElementCss {
	static fontFamily(family: 'sans' | 'serif' | 'mono'): string {
		return `var(--doc-font-${family})`;
	}

	static fontWeight(weight: keyof typeof FONT_WEIGHTS): string {
		return String(FONT_WEIGHTS[weight]);
	}

	/** A `border` value, or `none`. */
	static border(width: number, style: string, color: string): string {
		if (width <= 0 || style === 'none') {
			return 'none';
		}

		return `${width}pt ${style} ${color}`;
	}

	static text(props: TextStyleProps, color: string): Record<string, string> {
		let decoration = 'none';
		let fontStyle = 'normal';

		if (props.underline) {
			decoration = 'underline';
		}

		if (props.italic) {
			fontStyle = 'italic';
		}

		return {
			'font-family': ElementCss.fontFamily(props.fontFamily),
			'font-size': `${props.fontSize}pt`,
			'font-weight': ElementCss.fontWeight(props.fontWeight),
			'font-style': fontStyle,
			'text-decoration': decoration,
			'text-align': props.alignH,
			'justify-content': TEXT_ALIGN_V[props.alignV],
			'line-height': String(props.lineHeight),
			color,
			'background-color': props.backgroundColor ?? 'transparent',
			padding: `${props.padding}pt`,
			border: ElementCss.border(props.borderWidth, props.borderStyle, props.borderColor),
			'border-radius': `${props.borderRadius}pt`,
		};
	}
}
