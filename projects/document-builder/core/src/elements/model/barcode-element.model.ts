import { IValueContext } from '../interfaces/value-context.interface';
import { BarcodeElementProps } from '../types/barcode-element-props.type';
import { ElementInputKind } from '../types/element-input-kind.type';
import { DocumentElement } from './document-element.model';

/** A QR code or linear barcode. `format` names an encoder in the `BarcodeEncoderRegistry`. */
export class BarcodeElement extends DocumentElement<BarcodeElementProps> {
	inputKind(): ElementInputKind | null {
		return null;
	}

	override boundPaths(): readonly string[] {
		if (this.props.source === 'data' && this.props.path !== '') {
			return [this.props.path];
		}

		return [];
	}

	/** The text to encode. */
	content(context: IValueContext): string {
		if (this.props.source === 'static') {
			return this.props.value;
		}

		return context.formatter.toText(context.resolver.resolve(this.props.path));
	}
}
