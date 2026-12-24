import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { PdfInfo } from './pdf-info.model.ts';

describe('PdfInfo', () => {
	const OUTPUT = [
		'Producer:        Skia/PDF m159',
		'Pages:           3',
		'Page    1 size:  595.92 x 842.88 pts (A4)',
		'Page    1 rot:   0',
		'Page    2 size:  612 x 792 pts (letter)',
		'Page    2 rot:   90',
		'File size:       12379 bytes',
	].join('\n');

	it('reads the page count and each listed size', () => {
		const info = PdfInfo.parse(OUTPUT);

		assert.equal(info.pageCount, 3);
		assert.deepEqual(info.size(1), { widthPt: 595.92, heightPt: 842.88 });
	});

	it('turns the size of a rotated page', () => {
		assert.deepEqual(PdfInfo.parse(OUTPUT).size(2), { widthPt: 792, heightPt: 612 });
	});

	it('refuses output without a page count, and pages it does not list', () => {
		assert.throws(
			() => PdfInfo.parse("Syntax Error: Couldn't find trailer dictionary"),
			/not a PDF/,
		);
		assert.throws(() => PdfInfo.parse(OUTPUT).size(3), /no size for page 3/);
	});
});
