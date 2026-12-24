import type { IRenderRequest } from '../interfaces/render-request.interface.ts';
import { HttpError } from './http-error.model.ts';

/** Reads and checks the JSON body of `POST /render`. */
export class RenderRequestParser {
	static parse(body: Buffer): IRenderRequest {
		let value: unknown;

		try {
			value = JSON.parse(body.toString('utf8'));
		} catch {
			throw new HttpError(400, 'Send JSON with the print HTML in "html".');
		}

		if (typeof value !== 'object' || value === null) {
			throw new HttpError(400, 'Send JSON with the print HTML in "html".');
		}

		const html: unknown = Reflect.get(value, 'html');
		const title: unknown = Reflect.get(value, 'title');

		if (typeof html !== 'string' || html.trim() === '') {
			throw new HttpError(400, 'Send the print HTML in "html".');
		}

		let name = 'document';

		if (typeof title === 'string' && title.trim() !== '') {
			name = title.trim();
		}

		return { html, title: name };
	}
}
