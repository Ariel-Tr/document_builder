import { IBarcodeDrawing } from '../interfaces/barcode-drawing.interface';
import { IBarcodeEncodeOptions } from '../interfaces/barcode-encode-options.interface';
import { IBarcodeSvgOptions } from '../interfaces/barcode-svg-options.interface';
import { BarcodeDimension } from '../types/barcode-dimension.type';
import { BarcodeEncodingError } from './barcode-encoding-error.model';
import { BarcodeMatrix } from './barcode-matrix.model';
import { BarcodeSvgRenderer } from './barcode-svg-renderer.model';

/**
 * Base class of every barcode format. Add a format by extending it and registering
 * an instance in the `BarcodeEncoderRegistry`.
 */
export abstract class BarcodeEncoder {
	/** Name stored in a barcode element's `format` prop. */
	abstract readonly format: string;
	/** Translation key for the format's name. */
	abstract readonly labelKey: string;
	abstract readonly dimension: BarcodeDimension;
	/** Light modules the format needs around the symbol. */
	abstract readonly quietZone: number;

	/** Throws `BarcodeEncodingError` when `value` can't be encoded. */
	abstract encode(value: string, options?: IBarcodeEncodeOptions): BarcodeMatrix;

	canEncode(value: string, options?: IBarcodeEncodeOptions): boolean {
		try {
			this.encode(value, options);

			return true;
		} catch (error) {
			if (error instanceof BarcodeEncodingError) {
				return false;
			}

			throw error;
		}
	}

	/** Throws `BarcodeEncodingError` when `value` can't be encoded. */
	drawing(value: string, options: IBarcodeSvgOptions & IBarcodeEncodeOptions): IBarcodeDrawing {
		return new BarcodeSvgRenderer().drawing(
			this.encode(value, options),
			this.dimension,
			this.quietZone,
			options,
		);
	}

	toSvg(value: string, options: IBarcodeSvgOptions & IBarcodeEncodeOptions): string {
		return new BarcodeSvgRenderer().render(
			this.encode(value, options),
			this.dimension,
			this.quietZone,
			options,
		);
	}
}
