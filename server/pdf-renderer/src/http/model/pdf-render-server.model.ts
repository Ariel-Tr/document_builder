import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { ServerConfig } from '../../config/model/server-config.model.ts';
import type { PageRasterizer } from '../../raster/model/page-rasterizer.model.ts';
import { RasterizeError } from '../../raster/model/rasterize-error.model.ts';
import type { IPdfPrinter } from '../interfaces/pdf-printer.interface.ts';
import { HttpError } from './http-error.model.ts';
import { RasterRequestParser } from './raster-request-parser.model.ts';
import { RenderRequestParser } from './render-request-parser.model.ts';
import { RequestBody } from './request-body.model.ts';

/**
 * The reference PDF server's HTTP side:
 *
 * - `POST /render`: JSON `{ html, title }` (an `IPrintSnapshot`) → `application/pdf`
 * - `POST /rasterize?dpi=150&maxPages=20`: a PDF → JSON `{ pages: [{ widthMm, heightMm, png }] }`
 *   with each page as base64 PNG
 * - `GET /health`: what the server can do
 *
 * Browsers may call it only from the allowed origins.
 */
export class PdfRenderServer {
	private readonly config: ServerConfig;
	private readonly printer: IPdfPrinter | null;
	private readonly rasterizer: PageRasterizer | null;
	private readonly server: Server;

	constructor(
		config: ServerConfig,
		printer: IPdfPrinter | null,
		rasterizer: PageRasterizer | null,
	) {
		this.config = config;
		this.printer = printer;
		this.rasterizer = rasterizer;
		this.server = createServer((request, response) => {
			void this.handle(request, response);
		});
	}

	/** Starts listening; resolves with the address, whose port is the real one for port 0. */
	listen(): Promise<AddressInfo> {
		return new Promise((resolve, reject) => {
			this.server.once('error', reject);
			this.server.listen(this.config.port, this.config.host, () => {
				const address = this.server.address();

				if (address === null || typeof address === 'string') {
					reject(new Error('The server has no network address.'));

					return;
				}

				resolve(address);
			});
		});
	}

	async close(): Promise<void> {
		await new Promise<void>((resolve) => this.server.close(() => resolve()));
		await this.printer?.close();
	}

	private async handle(request: IncomingMessage, response: ServerResponse): Promise<void> {
		try {
			if (!this.allowCors(request, response)) {
				throw new HttpError(403, 'This origin may not use the PDF server.');
			}

			if (request.method === 'OPTIONS') {
				response.writeHead(204).end();

				return;
			}

			const url = new URL(request.url ?? '/', 'http://localhost');
			const route = `${request.method} ${url.pathname}`;

			switch (route) {
				case 'GET /health':
					this.sendJson(response, 200, this.health());

					return;
				case 'POST /render':
					await this.render(request, response);

					return;
				case 'POST /rasterize':
					await this.rasterize(request, response, url);

					return;
				default:
					throw new HttpError(404, 'There is no such route.');
			}
		} catch (error) {
			this.sendError(response, error);
		}
	}

	private async render(request: IncomingMessage, response: ServerResponse): Promise<void> {
		const printer = this.printer;

		if (!printer) {
			throw new HttpError(503, 'No Chrome was found. Install Chrome or set CHROME_PATH.');
		}

		const body = await RequestBody.read(request, this.config.maxBodyBytes);
		const { html, title } = RenderRequestParser.parse(body);
		const pdf = await printer.print(html);

		response.writeHead(200, {
			'Content-Type': 'application/pdf',
			'Content-Length': pdf.length,
			'Content-Disposition': `inline; filename*=UTF-8''${encodeURIComponent(`${title}.pdf`)}`,
		});
		response.end(pdf);
	}

	private async rasterize(
		request: IncomingMessage,
		response: ServerResponse,
		url: URL,
	): Promise<void> {
		const rasterizer = this.rasterizer;

		if (!rasterizer) {
			throw new HttpError(
				503,
				'PDF import needs poppler. Install it, or build the Docker image with npm run server:poppler.',
			);
		}

		const options = RasterRequestParser.options(url);
		const pdf = RasterRequestParser.pdf(
			await RequestBody.read(request, this.config.maxBodyBytes),
		);
		const pages = await rasterizer.rasterize(pdf, options);

		this.sendJson(response, 200, {
			pages: pages.map((page) => ({
				widthMm: page.widthMm,
				heightMm: page.heightMm,
				png: page.png.toString('base64'),
			})),
		});
	}

	private health(): Readonly<Record<string, unknown>> {
		return { render: this.printer !== null, rasterize: this.rasterizer?.label ?? null };
	}

	/** Adds CORS headers for an allowed origin. `false` when a browser calls from another one. */
	private allowCors(request: IncomingMessage, response: ServerResponse): boolean {
		const origin = request.headers.origin;

		if (origin === undefined) {
			return true;
		}

		if (!this.config.allows(origin)) {
			return false;
		}

		response.setHeader('Access-Control-Allow-Origin', origin);
		response.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
		response.setHeader('Access-Control-Allow-Headers', 'Content-Type');
		response.setHeader('Vary', 'Origin');

		return true;
	}

	private sendError(response: ServerResponse, error: unknown): void {
		if (response.headersSent) {
			response.destroy();

			return;
		}

		if (error instanceof HttpError) {
			this.sendJson(response, error.status, { error: error.message });

			return;
		}

		if (error instanceof RasterizeError) {
			this.sendJson(response, 422, { error: error.message });

			return;
		}

		console.error(error);
		this.sendJson(response, 500, { error: 'The server could not do that.' });
	}

	private sendJson(response: ServerResponse, status: number, body: unknown): void {
		const json = JSON.stringify(body);

		response.writeHead(status, {
			'Content-Type': 'application/json; charset=utf-8',
			'Content-Length': Buffer.byteLength(json),
		});
		response.end(json);
	}
}
