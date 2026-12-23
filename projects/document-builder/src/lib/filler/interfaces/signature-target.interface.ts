import { SignatureCanvas } from '../types/signature-canvas.type';

/** The canvas a signature image is drawn on: an `HTMLCanvasElement` in the browser. */
export interface ISignatureTarget {
	width: number;
	height: number;
	getContext(contextId: '2d'): SignatureCanvas | null;
	toBlob(callback: BlobCallback, type?: string): void;
}
