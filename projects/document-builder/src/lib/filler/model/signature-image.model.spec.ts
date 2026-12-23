import { TestSignatureTarget } from '../../testing/model/test-signature-target.model';
import { FILLER_DEFAULTS } from '../data/filler-defaults.data';
import { SignatureDrawing } from './signature-drawing.model';
import { SignatureImage } from './signature-image.model';

describe('SignatureImage', () => {
	function drawing(): SignatureDrawing {
		const result = new SignatureDrawing();

		result.begin({ x: 0.1, y: 0.5 });
		result.extend({ x: 0.9, y: 0.5 });
		result.end();

		return result;
	}

	it('draws the signature at the element size as a PNG', async () => {
		const target = new TestSignatureTarget();
		const blob = await SignatureImage.render(drawing(), target, 60, 20, '#123456', 1.5);

		expect(blob.type).toBe('image/png');
		expect(target.width).toBe(60 * FILLER_DEFAULTS.signaturePxPerMm);
		expect(target.height).toBe(20 * FILLER_DEFAULTS.signaturePxPerMm);
		expect(target.canvas.strokeStyle).toBe('#123456');
		expect(target.canvas.lineWidth).toBeCloseTo(
			1.5 * (25.4 / 72) * FILLER_DEFAULTS.signaturePxPerMm,
		);
	});

	it('keeps the background transparent', async () => {
		const target = new TestSignatureTarget();

		await SignatureImage.render(drawing(), target, 60, 20, '#000000', 1);

		expect(target.canvas.calls[0]).toBe('clearRect');
		expect(target.canvas.calls).not.toContain('fillRect');
	});

	it('fails when the browser makes no image', async () => {
		const target = new TestSignatureTarget();

		target.makesBlob = false;

		await expect(
			SignatureImage.render(drawing(), target, 60, 20, '#000000', 1),
		).rejects.toThrow("couldn't be made");
	});

	it("fails when the browser can't draw", async () => {
		const target = new TestSignatureTarget();

		target.drawable = false;

		await expect(
			SignatureImage.render(drawing(), target, 60, 20, '#000000', 1),
		).rejects.toThrow("can't draw");
	});

	it('turns points into pixels', () => {
		expect(SignatureImage.inkWidth(72, 1)).toBeCloseTo(25.4);
	});
});
