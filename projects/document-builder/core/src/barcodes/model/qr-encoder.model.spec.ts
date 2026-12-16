import { BarcodeEncodingError } from './barcode-encoding-error.model';
import { QrBitBuffer } from './qr-bit-buffer.model';
import { QrEncoder } from './qr-encoder.model';
import { QrReedSolomon } from './qr-reed-solomon.model';
import { QrSegment } from './qr-segment.model';
import { QrSymbol } from './qr-symbol.model';

/** FNV-1a, to pin large decoder-verified matrices without storing them in full. */
function fingerprint(rows: readonly string[]): string {
	const text = rows.join('\n');
	let hash = 0x811c9dc5;

	for (let i = 0; i < text.length; i++) {
		hash ^= text.charCodeAt(i);
		hash = Math.imul(hash, 0x01000193) >>> 0;
	}

	return hash.toString(16).padStart(8, '0');
}

function repeatPattern(pattern: string, length: number): string {
	return Array.from({ length }, (_, i) => pattern[i % pattern.length]).join('');
}

describe('QR building blocks', () => {
	it('packs bits into bytes and refuses values that do not fit', () => {
		const buffer = new QrBitBuffer();

		buffer.append(0b101, 3);
		buffer.append(0b11111, 5);

		expect(buffer.toBytes()).toEqual([0b10111111]);
		expect(() => buffer.append(4, 2)).toThrow(RangeError);
		buffer.append(1, 1);
		expect(() => buffer.toBytes()).toThrow(RangeError);
	});

	it('chooses the most compact mode for the whole text', () => {
		expect(QrSegment.make('01234567')).toMatchObject({ mode: 'numeric', characterCount: 8 });
		expect(QrSegment.make('01234567').data.length).toBe(27);
		expect(QrSegment.make('AC-42')).toMatchObject({ mode: 'alphanumeric', characterCount: 5 });
		expect(QrSegment.make('AC-42').data.length).toBe(28);
		expect(QrSegment.make('é')).toMatchObject({ mode: 'byte', characterCount: 2 });
		expect(QrSegment.make('hello')).toMatchObject({ mode: 'byte', characterCount: 5 });
	});

	it('uses the right character count width per version range', () => {
		expect(
			[9, 10, 26, 27].map((version) => QrSegment.characterCountBits('byte', version)),
		).toEqual([8, 16, 16, 16]);
		expect(
			[9, 10, 27].map((version) => QrSegment.characterCountBits('numeric', version)),
		).toEqual([10, 12, 14]);
	});

	it('matches the published HELLO WORLD 1-M codewords', () => {
		const data = QrEncoder.dataCodewords(QrSegment.make('HELLO WORLD'), 1, 'M');

		expect(data).toEqual([
			32, 91, 11, 120, 209, 114, 220, 77, 67, 64, 236, 17, 236, 17, 236, 17,
		]);
		expect(new QrReedSolomon(10).remainder(data)).toEqual([
			196, 35, 39, 119, 235, 215, 231, 226, 93, 23,
		]);
	});

	it('multiplies in GF(256) with the QR polynomial', () => {
		expect(QrReedSolomon.multiply(0x80, 2)).toBe(0x1d);
		expect(QrReedSolomon.multiply(7, 1)).toBe(7);
		expect(QrReedSolomon.multiply(0, 200)).toBe(0);
	});
});

describe('QrSymbol tables', () => {
	it('matches the ISO data capacities', () => {
		const capacities = {
			1: [19, 16, 13, 9],
			2: [34, 28, 22, 16],
			5: [108, 86, 62, 46],
			10: [274, 216, 154, 122],
			20: [861, 669, 485, 385],
			27: [1468, 1128, 808, 628],
			40: [2956, 2334, 1666, 1276],
		};

		for (const [version, expected] of Object.entries(capacities)) {
			const actual = (['L', 'M', 'Q', 'H'] as const).map((level) =>
				QrSymbol.dataCodewords(Number(version), level),
			);

			expect(actual).toEqual(expected);
		}
	});

	it('places alignment patterns where the standard puts them', () => {
		expect(QrSymbol.alignmentPositions(1)).toEqual([]);
		expect(QrSymbol.alignmentPositions(2)).toEqual([6, 18]);
		expect(QrSymbol.alignmentPositions(7)).toEqual([6, 22, 38]);
		expect(QrSymbol.alignmentPositions(32)).toEqual([6, 34, 60, 86, 112, 138]);
		expect(QrSymbol.alignmentPositions(36)).toEqual([6, 24, 50, 76, 102, 128, 154]);
		expect(QrSymbol.alignmentPositions(40)).toEqual([6, 30, 58, 86, 114, 142, 170]);
	});

	it('computes the standard format and version bits', () => {
		expect(QrSymbol.formatBits('L', 0)).toBe(0b111011111000100);
		expect(QrSymbol.formatBits('M', 0)).toBe(0b101010000010010);
		expect(QrSymbol.formatBits('Q', 0)).toBe(0b011010101011111);
		expect(QrSymbol.formatBits('H', 0)).toBe(0b001011010001001);
		expect(QrSymbol.versionBits(7)).toBe(0x07c94);
		expect(QrSymbol.versionBits(40)).toBe(0x28c69);
	});

	it('refuses invalid versions, codeword counts and masks', () => {
		expect(() => QrSymbol.rawDataModules(41)).toThrow(RangeError);
		expect(() => new QrSymbol(1, 'M', [])).toThrow(RangeError);
		expect(() => new QrSymbol(1, 'M', new Array<number>(16).fill(0), 8)).toThrow(RangeError);
	});
});

describe('QrEncoder', () => {
	const encoder = new QrEncoder();

	it('draws HELLO WORLD exactly as the decoder-verified reference', () => {
		const symbol = encoder.symbol('HELLO WORLD', { errorCorrection: 'M' });

		expect([symbol.version, symbol.mask]).toEqual([1, 0]);
		expect(symbol.toMatrix().toStrings()).toEqual([
			'#######...#.#.#######',
			'#.....#.###...#.....#',
			'#.###.#...#.#.#.###.#',
			'#.###.#...#.#.#.###.#',
			'#.###.#.#.###.#.###.#',
			'#.....#..###..#.....#',
			'#######.#.#.#.#######',
			'.....................',
			'#.#.#.#..#..#...#..#.',
			'.####...#..#....#...#',
			'...#######.#..#.##...',
			'####.#.##..###.#.###.',
			'.#..####.#.#..###.#.#',
			'........#.#...#...#.#',
			'#######.....#..#.##..',
			'#.....#..##...##.#...',
			'#.###.#.##..#.#######',
			'#.###.#...##.#.#...#.',
			'#.###.#.####.###.#..#',
			'#.....#....###...#.##',
			'#######.##.#.###....#',
		]);
	});

	it('matches every decoder-verified reference symbol', () => {
		const versionCase = (version: number): [string, { errorCorrection: 'M' }] => [
			repeatPattern('qrversion', QrSymbol.dataCodewords(version, 'M') - 3),
			{ errorCorrection: 'M' },
		];
		const references: [string, Parameters<QrEncoder['symbol']>[1], number, number, string][] = [
			['https://example.com/invoice/2026-0042?ref=abc', {}, 4, 2, '7871b196'],
			['Café ✓ ünïcödé', {}, 2, 2, 'afc3bcf1'],
			['Document builder test 123', { errorCorrection: 'L' }, 2, 4, '102d37e9'],
			['Document builder test 123', { errorCorrection: 'M' }, 2, 2, '16f81337'],
			['Document builder test 123', { errorCorrection: 'Q' }, 3, 4, '5a76b848'],
			['Document builder test 123', { errorCorrection: 'H' }, 4, 2, '2a097c9a'],
			['Mask pattern check', { mask: 0 }, 2, 0, 'b743e345'],
			['Mask pattern check', { mask: 1 }, 2, 1, '8dc37663'],
			['Mask pattern check', { mask: 2 }, 2, 2, '4deef913'],
			['Mask pattern check', { mask: 3 }, 2, 3, 'ba06a0af'],
			['Mask pattern check', { mask: 4 }, 2, 4, 'd3b8d885'],
			['Mask pattern check', { mask: 5 }, 2, 5, '8d4b7f36'],
			['Mask pattern check', { mask: 6 }, 2, 6, 'a72d20e7'],
			['Mask pattern check', { mask: 7 }, 2, 7, '85307b75'],
			[...versionCase(1), 1, 4, 'e013432b'],
			[...versionCase(2), 2, 2, 'fbfd2ec5'],
			[...versionCase(6), 6, 2, '1e3bc8de'],
			[...versionCase(7), 7, 4, '64e0ca81'],
			[...versionCase(10), 10, 2, 'd344ba05'],
			[...versionCase(14), 14, 2, '9bf1f7af'],
			[...versionCase(20), 20, 2, '2b80b115'],
			[...versionCase(27), 27, 2, '42de93bd'],
			[...versionCase(32), 32, 2, '7b29f438'],
			[...versionCase(40), 40, 2, '586eeadb'],
		];

		for (const [value, options, version, mask, hash] of references) {
			const symbol = encoder.symbol(value, options);

			expect([
				symbol.version,
				symbol.mask,
				fingerprint(symbol.toMatrix().toStrings()),
			]).toEqual([version, mask, hash]);
		}
	});

	it('picks the smallest version that fits and grows with the level', () => {
		expect(encoder.symbol('1'.repeat(41), { errorCorrection: 'L' }).version).toBe(1);
		expect(encoder.symbol('1'.repeat(42), { errorCorrection: 'L' }).version).toBe(2);
		expect(encoder.symbol('x'.repeat(2953), { errorCorrection: 'L' }).version).toBe(40);
	});

	it('refuses empty and oversized text', () => {
		expect(() => encoder.encode('')).toThrow(BarcodeEncodingError);
		expect(() => encoder.encode('x'.repeat(2954), { errorCorrection: 'L' })).toThrow(
			BarcodeEncodingError,
		);
		expect(encoder.canEncode('x'.repeat(1274), { errorCorrection: 'H' })).toBe(false);
		expect(encoder.canEncode('fits')).toBe(true);
	});
});
