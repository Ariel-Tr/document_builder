export class UnknownBarcodeFormatError extends Error {
	constructor(readonly format: string) {
		super(`No barcode format "${format}" is registered.`);
		this.name = 'UnknownBarcodeFormatError';
	}
}
