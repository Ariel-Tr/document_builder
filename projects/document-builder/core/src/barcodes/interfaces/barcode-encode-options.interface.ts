import { QrErrorCorrectionLevel } from '../types/qr-error-correction-level.type';

export interface IBarcodeEncodeOptions {
	/** QR only. Defaults to `M`. */
	readonly errorCorrection?: QrErrorCorrectionLevel;
	/** QR only: force mask pattern 0–7 instead of choosing the best one. */
	readonly mask?: number;
}
