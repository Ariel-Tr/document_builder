import { BindingResolver } from '../../binding/model/binding-resolver.model';
import { IValueContext } from '../interfaces/value-context.interface';
import { ElementInputKind } from '../types/element-input-kind.type';
import { TextElementProps } from '../types/text-element-props.type';
import { TextualElement } from './textual-element.model';

/** Fixed text, which may include `{{path}}` tokens filled from the data. */
export class TextElement extends TextualElement<TextElementProps> {
	inputKind(): ElementInputKind | null {
		return null;
	}

	override boundPaths(): readonly string[] {
		return BindingResolver.tokens(this.props.text);
	}

	displayText(context: IValueContext): string {
		return context.resolver.resolveText(this.props.text);
	}
}
