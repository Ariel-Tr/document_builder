import { FILLER_DEFAULTS } from '../data/filler-defaults.data';
import { ISignatureTarget } from '../interfaces/signature-target.interface';
import { SignatureDrawing } from './signature-drawing.model';

/** Turns a signature drawing into the PNG stored for a signature element. */
export class SignatureImage {
	/** Millimetres in a point. */
	static readonly MM_PER_PT = 25.4 / 72;

	/**
	 * Draws `drawing` on `target`, sized for an element of `widthMm` by `heightMm` at
	 * `FILLER_DEFAULTS.signaturePxPerMm`, in `color` at `inkWidthPt`. The background stays
	 * transparent.
	 */
	static render(
		drawing: SignatureDrawing,
		target: ISignatureTarget,
		widthMm: number,
		heightMm: number,
		color: string,
		inkWidthPt: number,
	): Promise<Blob> {
		const pxPerMm = FILLER_DEFAULTS.signaturePxPerMm;

		target.width = Math.max(1, Math.round(widthMm * pxPerMm));
		target.height = Math.max(1, Math.round(heightMm * pxPerMm));

		const canvas = target.getContext('2d');

		if (!canvas) {
			return Promise.reject(new Error("This browser can't draw the signature."));
		}

		drawing.draw(canvas, target.width, target.height, {
			color,
			width: SignatureImage.inkWidth(inkWidthPt, pxPerMm),
		});

		return new Promise((resolve, reject) => {
			target.toBlob((blob) => {
				if (blob) {
					resolve(blob);
				} else {
					reject(new Error("The signature image couldn't be made."));
				}
			}, 'image/png');
		});
	}

	/** The width in pixels of a `points` thick line at `pxPerMm`. */
	static inkWidth(points: number, pxPerMm: number): number {
		return points * SignatureImage.MM_PER_PT * pxPerMm;
	}
}
