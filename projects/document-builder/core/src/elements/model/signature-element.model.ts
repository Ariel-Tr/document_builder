import { ElementInputKind } from '../types/element-input-kind.type';
import { SignatureElementProps } from '../types/signature-element-props.type';
import { DocumentElement } from './document-element.model';

/**
 * A place for the filler to sign, by drawing on the screen.
 *
 * The signature is visual only: an image of the drawn strokes, optionally with a
 * device-confirmation record. It is not a legally binding e-signature. Legally
 * binding signatures (audit trail, timestamps, certificates) are on the roadmap.
 */
export class SignatureElement extends DocumentElement<SignatureElementProps> {
	inputKind(): ElementInputKind | null {
		return 'signature';
	}

	override needsDeviceConfirmation(): boolean {
		return this.props.confirmation === 'required';
	}
}
