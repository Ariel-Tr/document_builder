import { BarcodeEncoder } from './barcode-encoder.model';
import { Code128Encoder } from './code128-encoder.model';
import { QrEncoder } from './qr-encoder.model';
import { UnknownBarcodeFormatError } from './unknown-barcode-format-error.model';

/** Every barcode format the plugin can draw. Hosts add formats with `register()`. */
export class BarcodeEncoderRegistry {
	private readonly encoders = new Map<string, BarcodeEncoder>();

	/** A registry with QR and Code 128. */
	static withBuiltIns(): BarcodeEncoderRegistry {
		const registry = new BarcodeEncoderRegistry();

		registry.register(new QrEncoder());
		registry.register(new Code128Encoder());

		return registry;
	}

	register(encoder: BarcodeEncoder): void {
		if (this.encoders.has(encoder.format)) {
			throw new Error(`A barcode format "${encoder.format}" is already registered.`);
		}

		this.encoders.set(encoder.format, encoder);
	}

	has(format: string): boolean {
		return this.encoders.has(format);
	}

	get(format: string): BarcodeEncoder {
		const encoder = this.encoders.get(format);

		if (!encoder) {
			throw new UnknownBarcodeFormatError(format);
		}

		return encoder;
	}

	list(): readonly BarcodeEncoder[] {
		return [...this.encoders.values()];
	}
}
