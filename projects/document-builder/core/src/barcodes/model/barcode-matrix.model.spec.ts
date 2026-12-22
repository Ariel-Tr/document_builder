import { BarcodeMatrix } from './barcode-matrix.model';

describe('BarcodeMatrix', () => {
	it('keeps dark and light modules by position', () => {
		const matrix = BarcodeMatrix.fromRows([
			[true, false, true],
			[false, true, false],
		]);

		expect([matrix.width, matrix.height]).toEqual([3, 2]);
		expect(matrix.isDark(0, 0)).toBe(true);
		expect(matrix.isDark(1, 0)).toBe(false);
		expect(matrix.isDark(1, 1)).toBe(true);
		expect(matrix.toStrings()).toEqual(['#.#', '.#.']);
		expect(matrix.toStrings('1', '0')).toEqual(['101', '010']);
	});

	it('refuses rows of different lengths and allows an empty matrix', () => {
		expect(() => BarcodeMatrix.fromRows([[true], [true, false]])).toThrow(RangeError);
		expect(BarcodeMatrix.fromRows([]).toStrings()).toEqual([]);
	});
});
