import { QrBitBuffer } from './qr-bit-buffer.model';
import { QrSegment } from './qr-segment.model';

describe('QrSegment', () => {
	it('picks the densest mode for the text', () => {
		expect(QrSegment.make('01234567').mode).toBe('numeric');
		expect(QrSegment.make('AC-42').mode).toBe('alphanumeric');
		expect(QrSegment.make('hello').mode).toBe('byte');
	});

	it('packs digits in groups of three and letters in pairs', () => {
		// 10 + 10 + 7 bits, and 11 + 11 + 6 bits.
		expect(QrSegment.make('01234567').data.length).toBe(27);
		expect(QrSegment.make('AC-42').data.length).toBe(28);
	});

	it('stores other text as UTF-8 bytes', () => {
		const segment = QrSegment.make('é');

		expect(segment.characterCount).toBe(2);
		expect(segment.data.length).toBe(16);
	});

	it('widens the character count field for larger versions', () => {
		expect(
			[1, 10, 27].map((version) => QrSegment.characterCountBits('numeric', version)),
		).toEqual([10, 12, 14]);
		expect([9, 26, 40].map((version) => QrSegment.characterCountBits('byte', version))).toEqual(
			[8, 16, 16],
		);
	});

	it('counts its bits, or none when the count does not fit the version', () => {
		expect(QrSegment.make('01234567').totalBits(1)).toBe(4 + 10 + 27);
		expect(QrSegment.make('x'.repeat(256)).totalBits(1)).toBeNull();
		expect(QrSegment.make('x'.repeat(256)).totalBits(10)).toBe(4 + 16 + 256 * 8);
	});

	it('writes its mode, count and data', () => {
		const buffer = new QrBitBuffer();

		QrSegment.make('1').writeTo(buffer, 1);
		buffer.append(0, 6);

		// Mode 0001, count 0000000001, digit 0001.
		expect(buffer.toBytes()).toEqual([0b00010000, 0b00000100, 0b01000000]);
	});
});
