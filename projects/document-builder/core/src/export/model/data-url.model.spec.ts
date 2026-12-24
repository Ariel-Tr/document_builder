import { DataUrl } from './data-url.model';

describe('DataUrl', () => {
	it('encodes a blob as base64 with its own type', async () => {
		const url = await DataUrl.fromBlob(new Blob(['hello'], { type: 'text/plain' }));

		expect(url).toBe('data:text/plain;base64,aGVsbG8=');
	});

	it('uses the given type over the blob type, and a generic one when there is none', async () => {
		const bytes = new Uint8Array([0, 1, 2]);

		expect(await DataUrl.fromBlob(new Blob([bytes]), 'image/png')).toBe(
			'data:image/png;base64,AAEC',
		);
		expect(await DataUrl.fromBlob(new Blob([bytes]))).toBe(
			'data:application/octet-stream;base64,AAEC',
		);
	});

	it('encodes files larger than one chunk', () => {
		const bytes = new Uint8Array(0x8000 * 2 + 5).fill(255);
		const encoded = DataUrl.base64(bytes);

		expect(atob(encoded).length).toBe(bytes.length);
	});

	it('tells data URLs from other URLs', () => {
		expect(DataUrl.isDataUrl(' DATA:image/png;base64,AA')).toBe(true);
		expect(DataUrl.isDataUrl('https://example.com/a.png')).toBe(false);
		expect(DataUrl.isDataUrl('blob:local/1')).toBe(false);
	});
});
