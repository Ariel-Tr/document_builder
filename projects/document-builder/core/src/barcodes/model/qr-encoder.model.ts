import { IBarcodeEncodeOptions } from '../interfaces/barcode-encode-options.interface';
import { BarcodeDimension } from '../types/barcode-dimension.type';
import { QrErrorCorrectionLevel } from '../types/qr-error-correction-level.type';
import { BarcodeEncoder } from './barcode-encoder.model';
import { BarcodeEncodingError } from './barcode-encoding-error.model';
import { BarcodeMatrix } from './barcode-matrix.model';
import { QrBitBuffer } from './qr-bit-buffer.model';
import { QrSegment } from './qr-segment.model';
import { QrSymbol } from './qr-symbol.model';

/** QR Code, model 2, versions 1–40. Picks the smallest version that holds the text. */
export class QrEncoder extends BarcodeEncoder {
	readonly format = 'qr';
	readonly labelKey = 'barcode.qr';
	readonly dimension: BarcodeDimension = 'matrix';
	readonly quietZone = 4;

	encode(value: string, options: IBarcodeEncodeOptions = {}): BarcodeMatrix {
		return this.symbol(value, options).toMatrix();
	}

	/** The full symbol, with its chosen version and mask. */
	symbol(value: string, options: IBarcodeEncodeOptions = {}): QrSymbol {
		if (value === '') {
			throw new BarcodeEncodingError('There is nothing to encode.');
		}

		const level = options.errorCorrection ?? 'M';
		const segment = QrSegment.make(value);
		const version = QrEncoder.smallestVersion(segment, level);

		return new QrSymbol(
			version,
			level,
			QrEncoder.dataCodewords(segment, version, level),
			options.mask ?? null,
		);
	}

	private static smallestVersion(segment: QrSegment, level: QrErrorCorrectionLevel): number {
		for (let version = QrSymbol.MIN_VERSION; version <= QrSymbol.MAX_VERSION; version++) {
			const bits = segment.totalBits(version);

			if (bits !== null && bits <= QrSymbol.dataCodewords(version, level) * 8) {
				return version;
			}
		}

		throw new BarcodeEncodingError(
			`The text is too long for a QR code with error correction level ${level}.`,
		);
	}

	/** Segment bits, terminator and padding, as the data codewords of a `version` symbol. */
	static dataCodewords(
		segment: QrSegment,
		version: number,
		level: QrErrorCorrectionLevel,
	): number[] {
		const capacity = QrSymbol.dataCodewords(version, level) * 8;
		const buffer = new QrBitBuffer();

		segment.writeTo(buffer, version);
		buffer.append(0, Math.min(4, capacity - buffer.length));
		buffer.append(0, (8 - (buffer.length % 8)) % 8);

		for (let pad = 0xec; buffer.length < capacity; pad ^= 0xec ^ 0x11) {
			buffer.append(pad, 8);
		}

		return buffer.toBytes();
	}
}
