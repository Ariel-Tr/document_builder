import { QrBitBuffer } from './qr-bit-buffer.model';

describe('QrBitBuffer', () => {
	it('appends values most significant bit first and packs them into bytes', () => {
		const buffer = new QrBitBuffer();
		const other = new QrBitBuffer();

		buffer.append(0b1010, 4);
		other.append(0b0011, 4);
		buffer.appendBuffer(other);
		buffer.append(0xff, 8);

		expect(buffer.length).toBe(16);
		expect(buffer.toBytes()).toEqual([0b10100011, 0xff]);
	});

	it('refuses values that do not fit and lengths that are not whole bytes', () => {
		const buffer = new QrBitBuffer();

		expect(() => buffer.append(4, 2)).toThrow(RangeError);
		expect(() => buffer.append(1, 32)).toThrow(RangeError);

		buffer.append(1, 3);

		expect(() => buffer.toBytes()).toThrow(RangeError);
	});
});
