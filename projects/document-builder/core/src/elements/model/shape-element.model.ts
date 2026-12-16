import { ElementInputKind } from '../types/element-input-kind.type';
import { ElementProps } from '../types/element-props.type';
import { ShapeStrokeProps } from '../types/shape-stroke-props.type';
import { DocumentElement } from './document-element.model';

/** Base of the drawn shapes. The stroke colour is the element's `color`. */
export abstract class ShapeElement<
	P extends ElementProps & ShapeStrokeProps,
> extends DocumentElement<P> {
	inputKind(): ElementInputKind | null {
		return null;
	}
}
