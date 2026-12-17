import { QrMode } from '../types/qr-mode.type';

/** Four-bit mode indicator written before a segment. */
export const QR_MODE_INDICATORS: Readonly<Record<QrMode, number>> = {
	numeric: 0x1,
	alphanumeric: 0x2,
	byte: 0x4,
};
