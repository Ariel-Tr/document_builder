import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { ServerConfig } from '../../config/model/server-config.model.ts';
import type { IRasterOptions } from '../../raster/interfaces/raster-options.interface.ts';
import type { IRasterPage } from '../../raster/interfaces/raster-page.interface.ts';
import { PageRasterizer } from '../../raster/model/page-rasterizer.model.ts';
import type { IPdfPrinter } from '../interfaces/pdf-printer.interface.ts';
import { PdfRenderServer } from './pdf-render-server.model.ts';

/** Prints the HTML's length into a fake PDF. */
class FakePrinter implements IPdfPrinter {
	closed = false;

	async print(html: string): Promise<Buffer> {
		return Buffer.from(`%PDF-fake ${html.length}`);
	}

	async close(): Promise<void> {
		this.closed = true;
	}
}

/** Gives one A4 page per requested page. */
class FakeRasterizer extends PageRasterizer {
	readonly label = 'fake';
	options: IRasterOptions | null = null;

	protected async render(
		_workDir: string,
		options: IRasterOptions,
	): Promise<readonly IRasterPage[]> {
		this.options = options;

		return [{ png: Buffer.from('png'), widthMm: 210, heightMm: 297 }];
	}
}

/** The `error` message a refused request answers with. */
async function errorOf(response: Response): Promise<string> {
	const body: unknown = await response.json();

	assert.ok(
		typeof body === 'object' &&
			body !== null &&
			'error' in body &&
			typeof body.error === 'string',
	);

	return body.error;
}

describe('PdfRenderServer', () => {
	const config = ServerConfig.fromEnv({
		PORT: '0',
		ALLOWED_ORIGINS: 'http://localhost:4200',
		MAX_BODY_MB: '1',
	});
	const printer = new FakePrinter();
	const rasterizer = new FakeRasterizer();
	const server = new PdfRenderServer(config, printer, rasterizer);
	let base = '';

	before(async () => {
		const address = await server.listen();
		base = `http://127.0.0.1:${address.port}`;
	});

	after(async () => {
		await server.close();
	});

	it('prints a snapshot to PDF, named after its title', async () => {
		const response = await fetch(`${base}/render`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ html: '<p>Hello</p>', title: 'Offer letter', pageCount: 1 }),
		});

		assert.equal(response.status, 200);
		assert.equal(response.headers.get('content-type'), 'application/pdf');
		assert.equal(
			response.headers.get('content-disposition'),
			"inline; filename*=UTF-8''Offer%20letter.pdf",
		);
		assert.equal(await response.text(), '%PDF-fake 12');
	});

	it('renders PDF pages to base64 PNGs with their sizes', async () => {
		const response = await fetch(`${base}/rasterize?dpi=200&maxPages=3`, {
			method: 'POST',
			body: Buffer.from('%PDF-1.7'),
		});

		assert.equal(response.status, 200);
		assert.deepEqual(await response.json(), {
			pages: [{ widthMm: 210, heightMm: 297, png: Buffer.from('png').toString('base64') }],
		});
		assert.deepEqual(rasterizer.options, { dpi: 200, maxPages: 3 });
	});

	it('answers browsers on allowed origins only', async () => {
		const allowed = await fetch(`${base}/render`, {
			method: 'OPTIONS',
			headers: { Origin: 'http://localhost:4200' },
		});
		const refused = await fetch(`${base}/health`, { headers: { Origin: 'https://evil.test' } });

		assert.equal(allowed.status, 204);
		assert.equal(allowed.headers.get('access-control-allow-origin'), 'http://localhost:4200');
		assert.equal(refused.status, 403);
	});

	it('says what it can do', async () => {
		const response = await fetch(`${base}/health`);

		assert.deepEqual(await response.json(), { render: true, rasterize: 'fake' });
	});

	it('refuses bad requests with a message', async () => {
		const notPdf = await fetch(`${base}/rasterize`, { method: 'POST', body: 'hello' });
		const tooLarge = await fetch(`${base}/render`, {
			method: 'POST',
			body: JSON.stringify({ html: 'x'.repeat(2 * 1024 * 1024) }),
		});
		const missing = await fetch(`${base}/nowhere`);

		assert.equal(notPdf.status, 415);
		assert.match(await errorOf(notPdf), /PDF/);
		assert.equal(tooLarge.status, 413);
		assert.equal(missing.status, 404);
	});

	it('says what is missing when it has no printer or rasterizer', async () => {
		const bare = new PdfRenderServer(config, null, null);
		const address = await bare.listen();
		const url = `http://127.0.0.1:${address.port}`;

		const render = await fetch(`${url}/render`, { method: 'POST', body: '{"html":"<p></p>"}' });
		const rasterize = await fetch(`${url}/rasterize`, { method: 'POST', body: '%PDF-1.7' });

		assert.equal(render.status, 503);
		assert.match(await errorOf(render), /Chrome/);
		assert.equal(rasterize.status, 503);
		assert.match(await errorOf(rasterize), /poppler/);
		await bare.close();
	});
});
