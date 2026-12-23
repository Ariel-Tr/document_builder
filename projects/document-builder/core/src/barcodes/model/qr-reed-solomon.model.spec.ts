import { QrReedSolomon } from './qr-reed-solomon.model';

describe('QrReedSolomon', () => {
	it('multiplies in the QR Galois field', () => {
		expect(QrReedSolomon.multiply(7, 1)).toBe(7);
		expect(QrReedSolomon.multiply(7, 0)).toBe(0);
		expect(QrReedSolomon.multiply(0x80, 2)).toBe(0x1d);
	});

	it('computes the error correction codewords of HELLO WORLD at 1-M', () => {
		const data = [32, 91, 11, 120, 209, 114, 220, 77, 67, 64, 236, 17, 236, 17, 236, 17];

		expect(new QrReedSolomon(10).remainder(data)).toEqual([
			196, 35, 39, 119, 235, 215, 231, 226, 93, 23,
		]);
	});

	it('refuses degrees outside 1 to 255', () => {
		expect(() => new QrReedSolomon(0)).toThrow(RangeError);
		expect(() => new QrReedSolomon(256)).toThrow(RangeError);
	});
});
