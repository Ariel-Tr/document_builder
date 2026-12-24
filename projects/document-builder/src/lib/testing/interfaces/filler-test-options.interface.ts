import { IDocumentBuilderConfig } from '../../config/interfaces/document-builder-config.interface';
import { ISignatureTarget } from '../../filler/interfaces/signature-target.interface';

/** Setup for `FillerTestBed.create()`. */
export interface IFillerTestOptions {
	/** Config on top of the test bed's template, document and asset stores. */
	readonly config?: IDocumentBuilderConfig;
	/** The canvas signature images are drawn on; a `TestSignatureTarget` by default. */
	readonly signatureTarget?: () => ISignatureTarget;
}
