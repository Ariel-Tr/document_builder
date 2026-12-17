import { TEXT_STYLE_DESCRIPTORS } from '../data/text-style-descriptors.data';
import { ElementProps } from '../types/element-props.type';
import { TextStyleProps } from '../types/text-style-props.type';
import { DocumentElement } from './document-element.model';

/** Base of every element that shows styled text. */
export abstract class TextualElement<
	P extends ElementProps & TextStyleProps,
> extends DocumentElement<P> {
	/** Just the text styling, for renderers. */
	get textStyle(): TextStyleProps {
		const entries = TEXT_STYLE_DESCRIPTORS.map((descriptor) => [
			descriptor.key,
			this.props[descriptor.key],
		]);

		return Object.fromEntries(entries) as TextStyleProps;
	}
}
