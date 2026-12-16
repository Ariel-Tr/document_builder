import { BindingResolver } from '../../binding/model/binding-resolver.model';
import { IValueContext } from '../interfaces/value-context.interface';
import { ElementInputKind } from '../types/element-input-kind.type';
import { WatermarkElementProps } from '../types/watermark-element-props.type';
import { DocumentElement } from './document-element.model';

/**
 * Text or an image repeated across pages. Watermarks belong to the template, not to
 * a page; `pageScope` and `pageIds` choose the pages they appear on.
 */
export class WatermarkElement extends DocumentElement<WatermarkElementProps> {
	inputKind(): ElementInputKind | null {
		return null;
	}

	override boundPaths(): readonly string[] {
		if (this.props.content === 'text') {
			return BindingResolver.tokens(this.props.text);
		}

		return [];
	}

	appliesTo(pageId: string): boolean {
		if (this.props.pageScope === 'all') {
			return true;
		}

		return this.props.pageIds.includes(pageId);
	}

	displayText(context: IValueContext): string {
		return context.resolver.resolveText(this.props.text);
	}
}
