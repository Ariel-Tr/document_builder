import { ISignatureTarget } from '../../filler/interfaces/signature-target.interface';
import { TestCanvas } from './test-canvas.model';

/** A canvas element for tests: draws on a `TestCanvas` and makes a small PNG blob. */
export class TestSignatureTarget implements ISignatureTarget {
	width = 0;
	height = 0;
	readonly canvas = new TestCanvas();
	/** `false` makes `getContext` return nothing, as a browser without canvas would. */
	drawable = true;
	/** `false` makes `toBlob` fail, as a browser out of memory would. */
	makesBlob = true;

	getContext(): TestCanvas | null {
		if (this.drawable) {
			return this.canvas;
		}

		return null;
	}

	toBlob(callback: BlobCallback, type?: string): void {
		if (this.makesBlob) {
			callback(new Blob(['png'], { type: type ?? 'image/png' }));
		} else {
			callback(null);
		}
	}
}
