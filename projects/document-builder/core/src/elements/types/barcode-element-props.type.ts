export type BarcodeElementProps = {
	/** A format registered in the `BarcodeEncoderRegistry`, for example `qr` or `code128`. */
	readonly format: string;
	readonly source: 'static' | 'data';
	readonly value: string;
	readonly path: string;
	/** QR codes only. */
	readonly errorCorrection: 'L' | 'M' | 'Q' | 'H';
	/** Linear barcodes only: show the encoded text under the bars. */
	readonly showText: boolean;
	readonly backgroundColor: string | null;
};
