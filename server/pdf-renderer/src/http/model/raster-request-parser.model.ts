import type { IRasterOptions } from '../../raster/interfaces/raster-options.interface.ts';
import { HttpError } from './http-error.model.ts';

/** Reads `POST /rasterize?dpi=150&maxPages=20` and checks that the body is a PDF. */
export class RasterRequestParser {
	private static readonly PDF_SIGNATURE = '%PDF-';

	static options(url: URL): IRasterOptions {
		return {
			dpi: RasterRequestParser.integer(url.searchParams.get('dpi'), 150, 36, 600),
			maxPages: RasterRequestParser.integer(url.searchParams.get('maxPages'), 20, 1, 500),
		};
	}

	static pdf(body: Buffer): Buffer {
		if (body.subarray(0, 5).toString('latin1') !== RasterRequestParser.PDF_SIGNATURE) {
			throw new HttpError(415, 'Send a PDF file as the request body.');
		}

		return body;
	}

	private static integer(
		value: string | null,
		fallback: number,
		min: number,
		max: number,
	): number {
		const number = Number(value);

		if (value === null || value.trim() === '' || !Number.isInteger(number)) {
			return fallback;
		}

		return Math.min(max, Math.max(min, number));
	}
}
