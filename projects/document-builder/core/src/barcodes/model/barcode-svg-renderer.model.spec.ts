import { BarcodeEncoderRegistry } from './barcode-encoder-registry.model';
import { BarcodeMatrix } from './barcode-matrix.model';
import { BarcodeSvgRenderer } from './barcode-svg-renderer.model';
import { Code128Encoder } from './code128-encoder.model';
import { QrEncoder } from './qr-encoder.model';
import { UnknownBarcodeFormatError } from './unknown-barcode-format-error.model';

describe('BarcodeSvgRenderer', () => {
	const renderer = new BarcodeSvgRenderer();
	const matrix = BarcodeMatrix.fromRows([
		[true, true, false],
		[false, true, true],
	]);

	it('draws one rectangle per run of dark modules, inside the quiet zone', () => {
		const svg = renderer.render(matrix, 'matrix', 2, {
			color: '#112233',
			background: '#FFFFFF',
		});

		expect(svg).toContain('viewBox="0 0 7 6"');
		expect(svg).toContain('preserveAspectRatio="xMidYMid meet"');
		expect(svg).toContain('<rect width="7" height="6" fill="#FFFFFF"/>');
		expect(svg).toContain('d="M2 2h2v1h-2zM3 3h2v1h-2z"');
		expect(svg).toContain('fill="#112233"');
	});

	it('stretches linear codes to their box', () => {
		const svg = renderer.render(BarcodeMatrix.fromRows([[true, false, true]]), 'linear', 10, {
			color: '#000',
			background: null,
		});

		expect(svg).toContain('viewBox="0 0 23 1"');
		expect(svg).toContain('preserveAspectRatio="none"');
		expect(svg).not.toContain('<rect');
	});

	it('never writes a colour that is not hex into the markup', () => {
		const svg = renderer.render(matrix, 'matrix', 0, {
			color: '"/><script>',
			background: 'red',
		});

		expect(svg).not.toContain('script');
		expect(svg).toContain('fill="#000000"');
		expect(svg).not.toContain('<rect');
	});

	it('gives the same parts as a drawing for views that build their own SVG', () => {
		const drawing = renderer.drawing(matrix, 'matrix', 2, {
			color: '#112233',
			background: 'red',
		});

		expect(drawing).toEqual({
			width: 7,
			height: 6,
			preserveAspectRatio: 'xMidYMid meet',
			path: 'M2 2h2v1h-2zM3 3h2v1h-2z',
			color: '#112233',
			background: null,
		});
		expect(new Code128Encoder().drawing('A1', { color: '#000', background: null }).height).toBe(
			1,
		);
	});

	it('refuses rows of different lengths', () => {
		expect(() => BarcodeMatrix.fromRows([[true], [true, false]])).toThrow(RangeError);
	});
});

describe('BarcodeEncoderRegistry', () => {
	it('has QR and Code 128 built in', () => {
		const registry = BarcodeEncoderRegistry.withBuiltIns();

		expect(registry.list().map((encoder) => encoder.format)).toEqual(['qr', 'code128']);
		expect(registry.get('qr')).toBeInstanceOf(QrEncoder);
		expect(registry.has('ean13')).toBe(false);
		expect(() => registry.get('ean13')).toThrow(UnknownBarcodeFormatError);
		expect(() => registry.register(new Code128Encoder())).toThrow('already registered');
	});

	it('renders SVG straight from an encoder', () => {
		const svg = new QrEncoder().toSvg('HELLO', {
			color: '#222831',
			background: null,
			errorCorrection: 'H',
		});

		expect(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 29 29"')).toBe(
			true,
		);
	});
});
