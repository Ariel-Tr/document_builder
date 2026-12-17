import { CODE128_PATTERNS } from '../data/code128-patterns.data';
import { CODE128_SYMBOLS } from '../data/code128-symbols.data';
import { BarcodeDimension } from '../types/barcode-dimension.type';
import { Code128Set } from '../types/code128-set.type';
import { BarcodeEncoder } from './barcode-encoder.model';
import { BarcodeEncodingError } from './barcode-encoding-error.model';
import { BarcodeMatrix } from './barcode-matrix.model';

/**
 * Code 128 for printable ASCII (space to `~`). Uses code set B for text and
 * switches to code set C for runs of digits, which halves their width.
 */
export class Code128Encoder extends BarcodeEncoder {
	readonly format = 'code128';
	readonly labelKey = 'barcode.code128';
	readonly dimension: BarcodeDimension = 'linear';
	readonly quietZone = 10;

	encode(value: string): BarcodeMatrix {
		const symbols = this.symbolValues(value);
		const row: boolean[] = [];

		for (const symbol of symbols) {
			[...CODE128_PATTERNS[symbol]].forEach((width, index) => {
				const dark = index % 2 === 0;

				for (let i = 0; i < Number(width); i++) {
					row.push(dark);
				}
			});
		}

		return BarcodeMatrix.fromRows([row]);
	}

	/** Start code, data, checksum and stop code, as symbol values. */
	symbolValues(value: string): number[] {
		if (value === '') {
			throw new BarcodeEncodingError('There is nothing to encode.');
		}

		if (!/^[\x20-\x7e]+$/.test(value)) {
			throw new BarcodeEncodingError(
				'Code 128 here supports printable ASCII characters only.',
			);
		}

		const values = Code128Encoder.dataValues(value);
		const checksum = values.reduce(
			(sum, symbol, index) => sum + symbol * Math.max(index, 1),
			0,
		);

		return [...values, checksum % CODE128_SYMBOLS.checksumModulus, CODE128_SYMBOLS.stop];
	}

	private static dataValues(text: string): number[] {
		const values: number[] = [];
		let set: Code128Set | null = null;
		let i = 0;

		const switchTo = (next: Code128Set): void => {
			if (set === next) {
				return;
			}

			values.push(Code128Encoder.switchValue(set, next));
			set = next;
		};

		while (i < text.length) {
			const run = Code128Encoder.digitRun(text, i);

			if (!Code128Encoder.worthCodeC(text, i, run)) {
				switchTo('B');
				values.push(text.charCodeAt(i) - 32);
				i += 1;
				continue;
			}

			let pairs = run - (run % 2);

			// An odd run away from the start puts its first digit in set B, before switching.
			if (run % 2 === 1 && i > 0) {
				switchTo('B');
				values.push(text.charCodeAt(i) - 32);
				i += 1;
				pairs = run - 1;
			}

			switchTo('C');

			for (let k = 0; k < pairs; k += 2) {
				values.push(Number(text.slice(i + k, i + k + 2)));
			}

			i += pairs;
		}

		return values;
	}

	private static switchValue(from: Code128Set | null, to: Code128Set): number {
		if (from === null && to === 'B') {
			return CODE128_SYMBOLS.startB;
		}

		if (from === null) {
			return CODE128_SYMBOLS.startC;
		}

		if (to === 'B') {
			return CODE128_SYMBOLS.codeB;
		}

		return CODE128_SYMBOLS.codeC;
	}

	private static digitRun(text: string, start: number): number {
		let end = start;

		while (end < text.length && text[end] >= '0' && text[end] <= '9') {
			end += 1;
		}

		return end - start;
	}

	/** Set C pays off for 2+ digits that are the whole text, 4+ at either end, or 6+ in the middle. */
	private static worthCodeC(text: string, start: number, run: number): boolean {
		const atStart = start === 0;
		const atEnd = start + run === text.length;

		if (atStart && atEnd) {
			return run >= 2;
		}

		if (atStart || atEnd) {
			return run >= 4;
		}

		return run >= 6;
	}
}
