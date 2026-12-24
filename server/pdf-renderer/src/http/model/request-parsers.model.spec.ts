import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { RasterRequestParser } from './raster-request-parser.model.ts';
import { RenderRequestParser } from './render-request-parser.model.ts';

describe('RenderRequestParser', () => {
	it('reads the HTML and title of a snapshot', () => {
		const body = Buffer.from(
			JSON.stringify({ html: '<p>Hi</p>', title: ' Invoice ', pageCount: 1 }),
		);

		assert.deepEqual(RenderRequestParser.parse(body), { html: '<p>Hi</p>', title: 'Invoice' });
	});

	it('names the PDF "document" without a title', () => {
		assert.equal(
			RenderRequestParser.parse(Buffer.from('{"html":"<p></p>"}')).title,
			'document',
		);
	});

	it('refuses a body that is not JSON or has no HTML', () => {
		assert.throws(() => RenderRequestParser.parse(Buffer.from('<p>')), { status: 400 });
		assert.throws(() => RenderRequestParser.parse(Buffer.from('{"html":"  "}')), {
			status: 400,
		});
		assert.throws(() => RenderRequestParser.parse(Buffer.from('null')), { status: 400 });
	});
});

describe('RasterRequestParser', () => {
	it('reads the resolution and page limit, kept in range', () => {
		assert.deepEqual(RasterRequestParser.options(new URL('http://x/rasterize')), {
			dpi: 150,
			maxPages: 20,
		});
		assert.deepEqual(
			RasterRequestParser.options(new URL('http://x/rasterize?dpi=9000&maxPages=0')),
			{
				dpi: 600,
				maxPages: 1,
			},
		);
	});

	it('takes only PDF files', () => {
		assert.equal(RasterRequestParser.pdf(Buffer.from('%PDF-1.7 ...')).length, 12);
		assert.throws(() => RasterRequestParser.pdf(Buffer.from('\x89PNG')), { status: 415 });
	});
});
