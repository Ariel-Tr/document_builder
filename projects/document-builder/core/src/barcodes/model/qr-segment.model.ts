import { QR_ALPHANUMERIC_CHARSET } from '../data/qr-alphanumeric-charset.data';
import { QR_CHARACTER_COUNT_BITS } from '../data/qr-character-count-bits.data';
import { QR_MODE_INDICATORS } from '../data/qr-mode-indicators.data';
import { QrMode } from '../types/qr-mode.type';
import { QrBitBuffer } from './qr-bit-buffer.model';

/**
 * The text as one QR segment, in the most compact mode that holds all of it:
 * numeric, alphanumeric (upper case, digits and ` $%*+-./:`), or UTF-8 bytes.
 */
export class QrSegment {
	private constructor(
		readonly mode: QrMode,
		readonly characterCount: number,
		readonly data: QrBitBuffer,
	) {}

	static make(text: string): QrSegment {
		if (/^\d*$/.test(text)) {
			return QrSegment.numeric(text);
		}

		if ([...text].every((char) => QR_ALPHANUMERIC_CHARSET.includes(char))) {
			return QrSegment.alphanumeric(text);
		}

		return QrSegment.bytes(new TextEncoder().encode(text));
	}

	static characterCountBits(mode: QrMode, version: number): number {
		const widths = QR_CHARACTER_COUNT_BITS[mode];

		if (version <= 9) {
			return widths[0];
		}

		if (version <= 26) {
			return widths[1];
		}

		return widths[2];
	}

	/** Bits this segment needs in `version`, or `null` when its count field is too short. */
	totalBits(version: number): number | null {
		const countBits = QrSegment.characterCountBits(this.mode, version);

		if (this.characterCount >= 2 ** countBits) {
			return null;
		}

		return 4 + countBits + this.data.length;
	}

	/** Mode indicator, character count and data, ready for a symbol of `version`. */
	writeTo(buffer: QrBitBuffer, version: number): void {
		buffer.append(QR_MODE_INDICATORS[this.mode], 4);
		buffer.append(this.characterCount, QrSegment.characterCountBits(this.mode, version));
		buffer.appendBuffer(this.data);
	}

	private static numeric(digits: string): QrSegment {
		const data = new QrBitBuffer();

		for (let i = 0; i < digits.length; i += 3) {
			const group = digits.slice(i, i + 3);
			data.append(Number(group), group.length * 3 + 1);
		}

		return new QrSegment('numeric', digits.length, data);
	}

	private static alphanumeric(text: string): QrSegment {
		const data = new QrBitBuffer();
		let i = 0;

		for (; i + 2 <= text.length; i += 2) {
			const pair =
				QR_ALPHANUMERIC_CHARSET.indexOf(text[i]) * 45 +
				QR_ALPHANUMERIC_CHARSET.indexOf(text[i + 1]);
			data.append(pair, 11);
		}

		if (i < text.length) {
			data.append(QR_ALPHANUMERIC_CHARSET.indexOf(text[i]), 6);
		}

		return new QrSegment('alphanumeric', text.length, data);
	}

	private static bytes(bytes: Uint8Array): QrSegment {
		const data = new QrBitBuffer();

		for (const byte of bytes) {
			data.append(byte, 8);
		}

		return new QrSegment('byte', bytes.length, data);
	}
}
