import { QR_ECC_CODEWORDS_PER_BLOCK } from '../data/qr-ecc-codewords-per-block.data';
import { QR_ERROR_CORRECTION_BLOCKS } from '../data/qr-error-correction-blocks.data';
import { QR_FORMAT_LEVEL_BITS } from '../data/qr-format-level-bits.data';
import { QR_PENALTY_WEIGHTS } from '../data/qr-penalty-weights.data';
import { QrErrorCorrectionLevel } from '../types/qr-error-correction-level.type';
import { BarcodeMatrix } from './barcode-matrix.model';
import { QrReedSolomon } from './qr-reed-solomon.model';

/**
 * One QR code symbol: places the function patterns, error-corrected codewords,
 * mask and format information on the module grid (ISO/IEC 18004).
 */
export class QrSymbol {
	static readonly MIN_VERSION = 1;
	static readonly MAX_VERSION = 40;

	readonly size: number;
	/** The mask actually used (0–7). */
	readonly mask: number;

	private readonly modules: boolean[][];
	private readonly reserved: boolean[][];

	/** `dataCodewords` must be exactly `QrSymbol.dataCodewords(version, level)` bytes long. */
	constructor(
		readonly version: number,
		readonly level: QrErrorCorrectionLevel,
		dataCodewords: readonly number[],
		mask: number | null = null,
	) {
		QrSymbol.assertVersion(version);

		if (dataCodewords.length !== QrSymbol.dataCodewords(version, level)) {
			throw new RangeError('Wrong number of data codewords for this version and level.');
		}

		if (mask !== null && (!Number.isInteger(mask) || mask < 0 || mask > 7)) {
			throw new RangeError('A QR mask is a whole number from 0 to 7.');
		}

		this.size = version * 4 + 17;
		this.modules = QrSymbol.grid(this.size);
		this.reserved = QrSymbol.grid(this.size);

		this.drawFunctionPatterns();
		this.drawCodewords(this.withErrorCorrection(dataCodewords));
		this.mask = mask ?? this.bestMask();
		this.applyMask(this.mask);
		this.drawFormatBits(this.mask);
	}

	/** Modules available for data and error correction in `version`. */
	static rawDataModules(version: number): number {
		QrSymbol.assertVersion(version);

		let result = (16 * version + 128) * version + 64;

		if (version >= 2) {
			const alignmentCount = Math.floor(version / 7) + 2;
			result -= (25 * alignmentCount - 10) * alignmentCount - 55;

			if (version >= 7) {
				result -= 36;
			}
		}

		return result;
	}

	/** Data codewords (bytes) a symbol of this version and level holds. */
	static dataCodewords(version: number, level: QrErrorCorrectionLevel): number {
		const index = version - 1;
		const eccTotal =
			QR_ECC_CODEWORDS_PER_BLOCK[level][index] * QR_ERROR_CORRECTION_BLOCKS[level][index];

		return Math.floor(QrSymbol.rawDataModules(version) / 8) - eccTotal;
	}

	/** Centre row/column positions of the alignment patterns. */
	static alignmentPositions(version: number): number[] {
		if (version === 1) {
			return [];
		}

		const count = Math.floor(version / 7) + 2;
		const step = Math.floor((version * 8 + count * 3 + 5) / (count * 4 - 4)) * 2;
		const result = [6];

		for (let position = version * 4 + 10; result.length < count; position -= step) {
			result.splice(1, 0, position);
		}

		return result;
	}

	/** 15 format bits: level and mask, BCH-protected and XOR-masked. */
	static formatBits(level: QrErrorCorrectionLevel, mask: number): number {
		const data = (QR_FORMAT_LEVEL_BITS[level] << 3) | mask;
		let remainder = data;

		for (let i = 0; i < 10; i++) {
			remainder = (remainder << 1) ^ ((remainder >>> 9) * 0x537);
		}

		return ((data << 10) | remainder) ^ 0x5412;
	}

	/** 18 version bits (versions 7 and up), BCH-protected. */
	static versionBits(version: number): number {
		let remainder = version;

		for (let i = 0; i < 12; i++) {
			remainder = (remainder << 1) ^ ((remainder >>> 11) * 0x1f25);
		}

		return (version << 12) | remainder;
	}

	toMatrix(): BarcodeMatrix {
		return BarcodeMatrix.fromRows(this.modules);
	}

	private static assertVersion(version: number): void {
		if (
			!Number.isInteger(version) ||
			version < QrSymbol.MIN_VERSION ||
			version > QrSymbol.MAX_VERSION
		) {
			throw new RangeError('A QR version is a whole number from 1 to 40.');
		}
	}

	private static grid(size: number): boolean[][] {
		return Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
	}

	private static bit(value: number, index: number): boolean {
		return ((value >>> index) & 1) === 1;
	}

	private setFunction(x: number, y: number, dark: boolean): void {
		this.modules[y][x] = dark;
		this.reserved[y][x] = true;
	}

	private drawFunctionPatterns(): void {
		for (let i = 0; i < this.size; i++) {
			this.setFunction(6, i, i % 2 === 0);
			this.setFunction(i, 6, i % 2 === 0);
		}

		this.drawFinder(3, 3);
		this.drawFinder(this.size - 4, 3);
		this.drawFinder(3, this.size - 4);

		const positions = QrSymbol.alignmentPositions(this.version);
		const last = positions.length - 1;

		positions.forEach((y, i) => {
			positions.forEach((x, j) => {
				const overlapsFinder =
					(i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === 0);

				if (!overlapsFinder) {
					this.drawAlignment(x, y);
				}
			});
		});

		// Reserve the format areas now; the real bits are written after masking.
		this.drawFormatBits(0);
		this.drawVersionBits();
	}

	private drawFinder(centreX: number, centreY: number): void {
		for (let dy = -4; dy <= 4; dy++) {
			for (let dx = -4; dx <= 4; dx++) {
				const distance = Math.max(Math.abs(dx), Math.abs(dy));
				const x = centreX + dx;
				const y = centreY + dy;

				if (x >= 0 && x < this.size && y >= 0 && y < this.size) {
					this.setFunction(x, y, distance !== 2 && distance !== 4);
				}
			}
		}
	}

	private drawAlignment(centreX: number, centreY: number): void {
		for (let dy = -2; dy <= 2; dy++) {
			for (let dx = -2; dx <= 2; dx++) {
				this.setFunction(
					centreX + dx,
					centreY + dy,
					Math.max(Math.abs(dx), Math.abs(dy)) !== 1,
				);
			}
		}
	}

	private drawFormatBits(mask: number): void {
		const bits = QrSymbol.formatBits(this.level, mask);

		// Copy beside the top-left finder.
		for (let i = 0; i <= 5; i++) {
			this.setFunction(8, i, QrSymbol.bit(bits, i));
		}

		this.setFunction(8, 7, QrSymbol.bit(bits, 6));
		this.setFunction(8, 8, QrSymbol.bit(bits, 7));
		this.setFunction(7, 8, QrSymbol.bit(bits, 8));

		for (let i = 9; i < 15; i++) {
			this.setFunction(14 - i, 8, QrSymbol.bit(bits, i));
		}

		// Copy split between the top-right and bottom-left finders.
		for (let i = 0; i < 8; i++) {
			this.setFunction(this.size - 1 - i, 8, QrSymbol.bit(bits, i));
		}

		for (let i = 8; i < 15; i++) {
			this.setFunction(8, this.size - 15 + i, QrSymbol.bit(bits, i));
		}

		// The dark module.
		this.setFunction(8, this.size - 8, true);
	}

	private drawVersionBits(): void {
		if (this.version < 7) {
			return;
		}

		const bits = QrSymbol.versionBits(this.version);

		for (let i = 0; i < 18; i++) {
			const dark = QrSymbol.bit(bits, i);
			const a = this.size - 11 + (i % 3);
			const b = Math.floor(i / 3);

			this.setFunction(a, b, dark);
			this.setFunction(b, a, dark);
		}
	}

	/** Splits the data into blocks, adds error correction to each, and interleaves them. */
	private withErrorCorrection(data: readonly number[]): number[] {
		const index = this.version - 1;
		const blockCount = QR_ERROR_CORRECTION_BLOCKS[this.level][index];
		const eccLength = QR_ECC_CODEWORDS_PER_BLOCK[this.level][index];
		const rawCodewords = Math.floor(QrSymbol.rawDataModules(this.version) / 8);
		const shortBlockCount = blockCount - (rawCodewords % blockCount);
		const shortBlockLength = Math.floor(rawCodewords / blockCount);
		const reedSolomon = new QrReedSolomon(eccLength);
		const blocks: number[][] = [];
		let offset = 0;

		for (let i = 0; i < blockCount; i++) {
			let dataLength = shortBlockLength - eccLength;

			if (i >= shortBlockCount) {
				dataLength += 1;
			}

			const block = data.slice(offset, offset + dataLength);
			offset += dataLength;

			const ecc = reedSolomon.remainder(block);

			// Short blocks get a placeholder so every block has the same length while interleaving.
			if (i < shortBlockCount) {
				block.push(0);
			}

			blocks.push([...block, ...ecc]);
		}

		const result: number[] = [];

		for (let i = 0; i < blocks[0].length; i++) {
			blocks.forEach((block, j) => {
				if (i !== shortBlockLength - eccLength || j >= shortBlockCount) {
					result.push(block[i]);
				}
			});
		}

		return result;
	}

	/** Places the codewords in the zigzag order, skipping function modules. */
	private drawCodewords(codewords: readonly number[]): void {
		const totalBits = codewords.length * 8;
		let bitIndex = 0;

		for (let right = this.size - 1; right >= 1; right -= 2) {
			if (right === 6) {
				right = 5;
			}

			const upward = ((right + 1) & 2) === 0;

			for (let vertical = 0; vertical < this.size; vertical++) {
				let y = vertical;

				if (upward) {
					y = this.size - 1 - vertical;
				}

				for (let j = 0; j < 2; j++) {
					const x = right - j;

					if (!this.reserved[y][x] && bitIndex < totalBits) {
						this.modules[y][x] = QrSymbol.bit(
							codewords[bitIndex >>> 3],
							7 - (bitIndex & 7),
						);
						bitIndex += 1;
					}
				}
			}
		}
	}

	/** XORs the data modules with mask pattern `mask`. Applying it twice undoes it. */
	private applyMask(mask: number): void {
		for (let y = 0; y < this.size; y++) {
			for (let x = 0; x < this.size; x++) {
				if (!this.reserved[y][x] && QrSymbol.maskHit(mask, x, y)) {
					this.modules[y][x] = !this.modules[y][x];
				}
			}
		}
	}

	private static maskHit(mask: number, x: number, y: number): boolean {
		switch (mask) {
			case 0:
				return (x + y) % 2 === 0;
			case 1:
				return y % 2 === 0;
			case 2:
				return x % 3 === 0;
			case 3:
				return (x + y) % 3 === 0;
			case 4:
				return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0;
			case 5:
				return ((x * y) % 2) + ((x * y) % 3) === 0;
			case 6:
				return (((x * y) % 2) + ((x * y) % 3)) % 2 === 0;
			default:
				return (((x + y) % 2) + ((x * y) % 3)) % 2 === 0;
		}
	}

	private bestMask(): number {
		let best = 0;
		let lowest = Number.POSITIVE_INFINITY;

		for (let mask = 0; mask < 8; mask++) {
			this.applyMask(mask);
			this.drawFormatBits(mask);

			const penalty = this.penalty();

			if (penalty < lowest) {
				best = mask;
				lowest = penalty;
			}

			this.applyMask(mask);
		}

		return best;
	}

	private penalty(): number {
		let result = 0;

		for (let i = 0; i < this.size; i++) {
			result += this.linePenalty((j) => this.modules[i][j]);
			result += this.linePenalty((j) => this.modules[j][i]);
		}

		for (let y = 0; y < this.size - 1; y++) {
			for (let x = 0; x < this.size - 1; x++) {
				const dark = this.modules[y][x];

				if (
					dark === this.modules[y][x + 1] &&
					dark === this.modules[y + 1][x] &&
					dark === this.modules[y + 1][x + 1]
				) {
					result += QR_PENALTY_WEIGHTS.block;
				}
			}
		}

		const darkCount = this.modules.reduce(
			(sum, row) => sum + row.filter((dark) => dark).length,
			0,
		);
		const total = this.size * this.size;
		const steps = Math.ceil(Math.abs(darkCount * 20 - total * 10) / total) - 1;

		return result + steps * QR_PENALTY_WEIGHTS.balance;
	}

	/** Penalty for long runs and finder-like patterns along one row or column. */
	private linePenalty(moduleAt: (index: number) => boolean): number {
		const history = [0, 0, 0, 0, 0, 0, 0];
		let result = 0;
		let runDark = false;
		let runLength = 0;

		for (let i = 0; i < this.size; i++) {
			const dark = moduleAt(i);

			if (dark === runDark) {
				runLength += 1;

				if (runLength === 5) {
					result += QR_PENALTY_WEIGHTS.run;
				} else if (runLength > 5) {
					result += 1;
				}

				continue;
			}

			this.pushRun(runLength, history);

			if (!runDark) {
				result += QrSymbol.finderLikeCount(history) * QR_PENALTY_WEIGHTS.finderLike;
			}

			runDark = dark;
			runLength = 1;
		}

		// Close the line as if it continued into the light quiet zone.
		if (runDark) {
			this.pushRun(runLength, history);
			runLength = 0;
		}

		this.pushRun(runLength + this.size, history);

		return result + QrSymbol.finderLikeCount(history) * QR_PENALTY_WEIGHTS.finderLike;
	}

	private pushRun(length: number, history: number[]): void {
		let run = length;

		// The first run borders the light quiet zone.
		if (history[0] === 0) {
			run += this.size;
		}

		history.pop();
		history.unshift(run);
	}

	/** 1:1:3:1:1 dark-light pattern with 4 light modules on either side. */
	private static finderLikeCount(history: readonly number[]): number {
		const unit = history[1];
		const core =
			unit > 0 &&
			history[2] === unit &&
			history[3] === unit * 3 &&
			history[4] === unit &&
			history[5] === unit;
		let count = 0;

		if (core && history[0] >= unit * 4 && history[6] >= unit) {
			count += 1;
		}

		if (core && history[6] >= unit * 4 && history[0] >= unit) {
			count += 1;
		}

		return count;
	}
}
