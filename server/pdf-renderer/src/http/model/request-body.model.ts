import type { IncomingMessage } from 'node:http';
import { HttpError } from './http-error.model.ts';

/** Reads a request body into memory, refusing one larger than the limit. */
export class RequestBody {
	static read(request: IncomingMessage, maxBytes: number): Promise<Buffer> {
		const declared = Number(request.headers['content-length']);

		if (Number.isFinite(declared) && declared > maxBytes) {
			request.resume();

			return Promise.reject(RequestBody.tooLarge(maxBytes));
		}

		return new Promise((resolve, reject) => {
			const chunks: Buffer[] = [];
			let size = 0;

			request.on('data', (chunk: Buffer) => {
				size += chunk.length;

				if (size > maxBytes) {
					request.removeAllListeners('data');
					request.resume();
					reject(RequestBody.tooLarge(maxBytes));

					return;
				}

				chunks.push(chunk);
			});
			request.on('end', () => resolve(Buffer.concat(chunks)));
			request.on('error', reject);
		});
	}

	private static tooLarge(maxBytes: number): HttpError {
		return new HttpError(
			413,
			`The request is larger than ${Math.round(maxBytes / 1024 / 1024)} MB.`,
		);
	}
}
