import { IPageRasterizer, IRasterizedPage, IRasterizeOptions } from 'document-builder/core';
import { PdfServerClient } from './pdf-server-client.model';
import { PdfServerError } from './pdf-server-error.model';

/** Renders PDF pages to PNG images through the reference server's `POST /rasterize`. */
export class HttpPageRasterizer extends PdfServerClient implements IPageRasterizer {
	async rasterize(pdf: Blob, options: IRasterizeOptions): Promise<readonly IRasterizedPage[]> {
		const query = new URLSearchParams({
			dpi: String(options.dpi),
			maxPages: String(options.maxPages),
		});
		const response = await this.post(`/rasterize?${query}`, pdf, 'application/pdf');
		const body: unknown = await response.json();
		const pages: unknown = HttpPageRasterizer.field(body, 'pages');

		if (!Array.isArray(pages)) {
			throw new PdfServerError('The PDF server sent no pages.');
		}

		return pages.map((page) => HttpPageRasterizer.readPage(page));
	}

	private static readPage(page: unknown): IRasterizedPage {
		const widthMm = HttpPageRasterizer.field(page, 'widthMm');
		const heightMm = HttpPageRasterizer.field(page, 'heightMm');
		const png = HttpPageRasterizer.field(page, 'png');

		if (
			typeof widthMm !== 'number' ||
			typeof heightMm !== 'number' ||
			typeof png !== 'string'
		) {
			throw new PdfServerError('The PDF server sent a page it could not describe.');
		}

		const bytes = Uint8Array.from(atob(png), (character) => character.charCodeAt(0));

		return { image: new Blob([bytes], { type: 'image/png' }), widthMm, heightMm };
	}

	private static field(value: unknown, key: string): unknown {
		if (typeof value !== 'object' || value === null) {
			return undefined;
		}

		return Reflect.get(value, key);
	}
}
