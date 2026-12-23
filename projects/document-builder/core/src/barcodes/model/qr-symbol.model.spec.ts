import { QrSymbol } from './qr-symbol.model';

describe('QrSymbol', () => {
	it('knows the capacity and layout of each version', () => {
		expect(QrSymbol.rawDataModules(1)).toBe(208);
		expect(QrSymbol.rawDataModules(40)).toBe(29648);
		expect(
			(['L', 'M', 'Q', 'H'] as const).map((level) => QrSymbol.dataCodewords(1, level)),
		).toEqual([19, 16, 13, 9]);
		expect(QrSymbol.alignmentPositions(1)).toEqual([]);
		expect(QrSymbol.alignmentPositions(2)).toEqual([6, 18]);
		expect(QrSymbol.alignmentPositions(7)).toEqual([6, 22, 38]);
	});

	it('protects the format and version information', () => {
		expect(QrSymbol.formatBits('M', 0)).toBe(0x5412);
		expect(QrSymbol.formatBits('L', 4)).toBe(0b110011000101111);
		expect(QrSymbol.versionBits(7)).toBe(0x07c94);
	});

	it('draws finder and timing patterns and the dark module', () => {
		const symbol = new QrSymbol(1, 'M', new Array<number>(16).fill(0), 0);
		const rows = symbol.toMatrix().toStrings();

		expect(symbol.size).toBe(21);
		expect(symbol.mask).toBe(0);
		expect(rows[0].slice(0, 7)).toBe('#######');
		expect(rows[0].slice(14)).toBe('#######');
		expect(rows[20].slice(0, 7)).toBe('#######');
		expect(rows[6].slice(8, 13)).toBe('#.#.#');
		expect(rows[13][8]).toBe('#');
	});

	it('picks a mask when none is given', () => {
		const symbol = new QrSymbol(1, 'L', new Array<number>(19).fill(0));

		expect(symbol.mask).toBeGreaterThanOrEqual(0);
		expect(symbol.mask).toBeLessThanOrEqual(7);
	});

	it('refuses a wrong version, data length or mask', () => {
		expect(() => new QrSymbol(41, 'M', [])).toThrow(RangeError);
		expect(() => new QrSymbol(1, 'M', [1, 2, 3])).toThrow(RangeError);
		expect(() => new QrSymbol(1, 'M', new Array<number>(16).fill(0), 8)).toThrow(RangeError);
	});
});
