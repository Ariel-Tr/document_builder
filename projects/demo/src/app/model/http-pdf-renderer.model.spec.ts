import { ServerFetch } from '../types/server-fetch.type';
import { HttpPdfRenderer } from './http-pdf-renderer.model';

describe('HttpPdfRenderer', () => {
	const snapshot = { html: '<p>Hi</p>', title: 'Offer', pageCount: 1 };

	it('posts the snapshot as JSON and gives back the PDF', async () => {
		const requests: { url: string; init: RequestInit }[] = [];
		const fetcher: ServerFetch = async (url, init) => {
			requests.push({ url, init });

			return new Response('%PDF-1.7', { headers: { 'content-type': 'application/pdf' } });
		};

		const pdf = await new HttpPdfRenderer('http://localhost:4300/', fetcher).render(snapshot);

		expect(await pdf.text()).toBe('%PDF-1.7');
		expect(requests).toEqual([
			{
				url: 'http://localhost:4300/render',
				init: {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify(snapshot),
				},
			},
		]);
	});

	it("fails with the server's message", async () => {
		const fetcher: ServerFetch = async () =>
			new Response(JSON.stringify({ error: 'No Chrome was found.' }), { status: 503 });

		await expect(new HttpPdfRenderer('http://x', fetcher).render(snapshot)).rejects.toThrow(
			'No Chrome was found.',
		);
	});

	it('says how to start the server when it is not running', async () => {
		const fetcher: ServerFetch = async () => {
			throw new TypeError('Failed to fetch');
		};

		await expect(new HttpPdfRenderer('http://x', fetcher).render(snapshot)).rejects.toThrow(
			/npm run server/,
		);
	});

	it('falls back to the status when the error is not JSON', async () => {
		const fetcher: ServerFetch = async () => new Response('Bad gateway', { status: 502 });

		await expect(new HttpPdfRenderer('http://x', fetcher).render(snapshot)).rejects.toThrow(
			'The PDF server answered 502.',
		);
	});
});
