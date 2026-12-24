import { ServerFetch } from '../types/server-fetch.type';
import { HttpPageRasterizer } from './http-page-rasterizer.model';

describe('HttpPageRasterizer', () => {
	const pdf = new Blob(['%PDF-1.7'], { type: 'application/pdf' });

	function serve(body: unknown): { fetcher: ServerFetch; urls: string[] } {
		const urls: string[] = [];
		const fetcher: ServerFetch = async (url) => {
			urls.push(url);

			return new Response(JSON.stringify(body), {
				headers: { 'content-type': 'application/json' },
			});
		};

		return { fetcher, urls };
	}

	it('posts the PDF with the resolution and page limit, and reads the pages', async () => {
		const { fetcher, urls } = serve({
			pages: [{ widthMm: 210, heightMm: 297, png: btoa('png-bytes') }],
		});

		const pages = await new HttpPageRasterizer('http://localhost:4300', fetcher).rasterize(
			pdf,
			{
				dpi: 150,
				maxPages: 4,
			},
		);

		expect(urls).toEqual(['http://localhost:4300/rasterize?dpi=150&maxPages=4']);
		expect(pages.map((page) => [page.widthMm, page.heightMm, page.image.type])).toEqual([
			[210, 297, 'image/png'],
		]);
		expect(new TextDecoder().decode(await pages[0].image.arrayBuffer())).toBe('png-bytes');
	});

	it('refuses an answer without pages, or with a page it can not read', async () => {
		const options = { dpi: 150, maxPages: 4 };

		await expect(
			new HttpPageRasterizer('http://x', serve({}).fetcher).rasterize(pdf, options),
		).rejects.toThrow('no pages');
		await expect(
			new HttpPageRasterizer(
				'http://x',
				serve({ pages: [{ widthMm: 1 }] }).fetcher,
			).rasterize(pdf, options),
		).rejects.toThrow('could not describe');
	});
});
