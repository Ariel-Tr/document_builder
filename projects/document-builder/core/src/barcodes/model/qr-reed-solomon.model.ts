/** Reed-Solomon error correction over GF(2^8) with the QR polynomial 0x11D. */
export class QrReedSolomon {
	private readonly divisor: readonly number[];

	constructor(readonly degree: number) {
		if (degree < 1 || degree > 255) {
			throw new RangeError('The degree must be between 1 and 255.');
		}

		this.divisor = QrReedSolomon.generator(degree);
	}

	/** Field multiplication. */
	static multiply(x: number, y: number): number {
		let z = 0;

		for (let i = 7; i >= 0; i--) {
			z = (z << 1) ^ ((z >>> 7) * 0x11d);
			z ^= ((y >>> i) & 1) * x;
		}

		return z & 0xff;
	}

	/** The error correction codewords for `data`. */
	remainder(data: readonly number[]): number[] {
		const result = this.divisor.map(() => 0);

		for (const byte of data) {
			const factor = byte ^ (result.shift() ?? 0);
			result.push(0);
			this.divisor.forEach((coefficient, index) => {
				result[index] ^= QrReedSolomon.multiply(coefficient, factor);
			});
		}

		return result;
	}

	/** Coefficients of (x - 2^0)(x - 2^1)…(x - 2^(degree-1)), highest power first, leading 1 dropped. */
	private static generator(degree: number): number[] {
		const result: number[] = new Array<number>(degree - 1).fill(0);
		result.push(1);

		let root = 1;

		for (let i = 0; i < degree; i++) {
			for (let j = 0; j < result.length; j++) {
				result[j] = QrReedSolomon.multiply(result[j], root);

				if (j + 1 < result.length) {
					result[j] ^= result[j + 1];
				}
			}

			root = QrReedSolomon.multiply(root, 0x02);
		}

		return result;
	}
}
