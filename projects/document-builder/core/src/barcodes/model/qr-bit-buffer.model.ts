/** A growing sequence of bits, most significant bit first. */
export class QrBitBuffer {
	private readonly bits: boolean[] = [];

	get length(): number {
		return this.bits.length;
	}

	/** Appends the lowest `length` bits of `value`. */
	append(value: number, length: number): void {
		if (length < 0 || length > 31 || value >>> length !== 0) {
			throw new RangeError(`${value} doesn't fit in ${length} bits.`);
		}

		for (let i = length - 1; i >= 0; i--) {
			this.bits.push(((value >>> i) & 1) === 1);
		}
	}

	appendBuffer(other: QrBitBuffer): void {
		this.bits.push(...other.bits);
	}

	/** Packs the bits into bytes. The length must be a multiple of 8. */
	toBytes(): number[] {
		if (this.bits.length % 8 !== 0) {
			throw new RangeError('The bit length must be a multiple of 8.');
		}

		const bytes: number[] = [];

		for (let i = 0; i < this.bits.length; i += 8) {
			let byte = 0;

			for (let j = 0; j < 8; j++) {
				byte = (byte << 1) | Number(this.bits[i + j]);
			}

			bytes.push(byte);
		}

		return bytes;
	}
}
