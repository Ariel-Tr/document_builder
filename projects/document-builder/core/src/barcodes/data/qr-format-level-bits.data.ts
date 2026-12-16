import { QrErrorCorrectionLevel } from '../types/qr-error-correction-level.type';

/** The two bits that name the error correction level in the format information. */
export const QR_FORMAT_LEVEL_BITS: Readonly<Record<QrErrorCorrectionLevel, number>> = {
	L: 1,
	M: 0,
	Q: 3,
	H: 2,
};
