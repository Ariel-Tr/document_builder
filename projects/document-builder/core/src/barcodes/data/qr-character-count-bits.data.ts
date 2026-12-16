import { QrMode } from '../types/qr-mode.type';

/** Length of the character count field for versions 1–9, 10–26 and 27–40. */
export const QR_CHARACTER_COUNT_BITS: Readonly<Record<QrMode, readonly [number, number, number]>> =
	{
		numeric: [10, 12, 14],
		alphanumeric: [9, 11, 13],
		byte: [8, 16, 16],
	};
