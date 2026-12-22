import { BarcodeEncoderRegistry } from './barcode-encoder-registry.model';
import { QrEncoder } from './qr-encoder.model';
import { UnknownBarcodeFormatError } from './unknown-barcode-format-error.model';

describe('BarcodeEncoderRegistry', () => {
	it('knows QR codes and Code 128, in that order', () => {
		const registry = BarcodeEncoderRegistry.withBuiltIns();

		expect(registry.list().map((encoder) => encoder.format)).toEqual(['qr', 'code128']);
		expect(registry.has('qr')).toBe(true);
		expect(registry.get('code128').dimension).toBe('linear');
	});

	it('refuses unknown and duplicate formats', () => {
		const registry = BarcodeEncoderRegistry.withBuiltIns();

		expect(registry.has('ean13')).toBe(false);
		expect(() => registry.get('ean13')).toThrow(UnknownBarcodeFormatError);
		expect(() => registry.register(new QrEncoder())).toThrow('already registered');
	});
});
