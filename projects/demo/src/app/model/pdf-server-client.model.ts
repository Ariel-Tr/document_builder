import { ServerFetch } from '../types/server-fetch.type';
import { PdfServerError } from './pdf-server-error.model';

/**
 * Base class of the demo's clients for the reference PDF server (`server/pdf-renderer`).
 * A host app writes its own, talking to its own backend.
 */
export abstract class PdfServerClient {
	protected readonly baseUrl: string;
	private readonly fetcher: ServerFetch;

	constructor(baseUrl: string, fetcher: ServerFetch = (url, init) => fetch(url, init)) {
		this.baseUrl = baseUrl.replace(/\/+$/, '');
		this.fetcher = fetcher;
	}

	/** Posts `body` to `path`; an error status becomes a `PdfServerError` with the server's message. */
	protected async post(path: string, body: BodyInit, contentType: string): Promise<Response> {
		let response: Response;

		try {
			response = await this.fetcher(`${this.baseUrl}${path}`, {
				method: 'POST',
				headers: { 'Content-Type': contentType },
				body,
			});
		} catch {
			throw new PdfServerError(
				`The PDF server at ${this.baseUrl} can't be reached. Start it with npm run server.`,
			);
		}

		if (!response.ok) {
			throw new PdfServerError(await PdfServerClient.messageOf(response));
		}

		return response;
	}

	private static async messageOf(response: Response): Promise<string> {
		try {
			const body: unknown = await response.json();

			if (typeof body === 'object' && body !== null) {
				const error: unknown = Reflect.get(body, 'error');

				if (typeof error === 'string') {
					return error;
				}
			}
		} catch {
			// Not JSON: fall back to the status.
		}

		return `The PDF server answered ${response.status}.`;
	}
}
