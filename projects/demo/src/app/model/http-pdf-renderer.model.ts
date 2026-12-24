import { IPdfRenderer, IPrintSnapshot } from 'document-builder/core';
import { PdfServerClient } from './pdf-server-client.model';

/** Turns print HTML into a PDF through the reference server's `POST /render`. */
export class HttpPdfRenderer extends PdfServerClient implements IPdfRenderer {
	async render(snapshot: IPrintSnapshot): Promise<Blob> {
		const response = await this.post('/render', JSON.stringify(snapshot), 'application/json');

		return response.blob();
	}
}
