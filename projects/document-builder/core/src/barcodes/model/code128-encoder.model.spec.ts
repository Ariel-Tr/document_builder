import { CODE128_PATTERNS } from '../data/code128-patterns.data';
import { BarcodeEncodingError } from './barcode-encoding-error.model';
import { Code128Encoder } from './code128-encoder.model';

describe('Code128Encoder', () => {
	const encoder = new Code128Encoder();

	it('has 107 patterns of 11 modules each, and a 13-module stop', () => {
		const widths = CODE128_PATTERNS.map((pattern) =>
			[...pattern].reduce((sum, width) => sum + Number(width), 0),
		);

		expect(CODE128_PATTERNS).toHaveLength(107);
		expect(widths.slice(0, 106).every((width) => width === 11)).toBe(true);
		expect(widths[106]).toBe(13);
		expect(new Set(CODE128_PATTERNS).size).toBe(107);
	});

	it('computes the reference checksum', () => {
		// Start B (104) + 1×P(48) + 2×J(42) + 3×J(42) + 4×1(17) + 5×2(18) + 6×3(19) + 7×C(35) = 879; 879 mod 103 = 55.
		expect(encoder.symbolValues('PJJ123C')).toEqual([104, 48, 42, 42, 17, 18, 19, 35, 55, 106]);
		expect(encoder.symbolValues('1234')).toEqual([105, 12, 34, 82, 106]);
		expect(encoder.symbolValues('00')).toEqual([105, 0, 2, 106]);
	});

	it('switches to code set C for long digit runs only', () => {
		expect(encoder.symbolValues('12345')).toEqual([105, 12, 34, 100, 21, 54, 106]);
		expect(encoder.symbolValues('AB12345678CD')).toEqual([
			104, 33, 34, 99, 12, 34, 56, 78, 100, 35, 36, 90, 106,
		]);
		expect(encoder.symbolValues('1234567AB')).toEqual([
			105, 12, 34, 56, 100, 23, 33, 34, 68, 106,
		]);
		expect(encoder.symbolValues('A1234567B')).toEqual([
			104, 33, 17, 99, 23, 45, 67, 100, 34, 99, 106,
		]);
		expect(encoder.symbolValues('AB1234')).toEqual([104, 33, 34, 99, 12, 34, 102, 106]);
		expect(encoder.symbolValues('1234AB')).toEqual([105, 12, 34, 100, 33, 34, 66, 106]);
		expect(encoder.symbolValues('AB123')).toEqual([104, 33, 34, 17, 18, 19, 11, 106]);
		expect(encoder.symbolValues('Hello, World!')).toEqual([
			104, 40, 69, 76, 76, 79, 12, 0, 55, 79, 82, 76, 68, 1, 76, 106,
		]);
	});

	it('draws bars and spaces as one row of modules', () => {
		const matrix = encoder.encode('Hi');

		expect(matrix.height).toBe(1);
		expect(matrix.toStrings()).toEqual([
			'##.#..#....##...#.#...#....##.#..#..####.#..##...###.#.##',
		]);
	});

	it('accepts printable ASCII only', () => {
		expect(() => encoder.encode('')).toThrow(BarcodeEncodingError);
		expect(() => encoder.encode('Café')).toThrow(BarcodeEncodingError);
		expect(() => encoder.encode('tab\there')).toThrow(BarcodeEncodingError);
		expect(encoder.canEncode(' ~')).toBe(true);
	});
});
