import { UrlFetcher } from '../types/url-fetcher.type';
import { ImageInliner } from './image-inliner.model';

describe('ImageInliner', () => {
	const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47]);

	function fetcher(blocked: readonly string[] = []): UrlFetcher & { calls: string[] } {
		const calls: string[] = [];
		const fetch = async (url: string): Promise<Response> => {
			calls.push(url);

			if (blocked.includes(url)) {
				throw new TypeError('Failed to fetch');
			}

			if (url.endsWith('/missing.png')) {
				return new Response('', { status: 404 });
			}

			return new Response(PNG, { headers: { 'content-type': 'image/png' } });
		};

		return Object.assign(fetch, { calls });
	}

	function pages(html: string): HTMLElement {
		const root = document.createElement('div');

		root.innerHTML = html;

		return root;
	}

	it('inlines image URLs and leaves data URLs alone', async () => {
		const fetch = fetcher();
		const root = pages(`
			<img src="https://cdn.test/logo.png">
			<img src="data:image/png;base64,AA">
		`);

		const kept = await new ImageInliner(fetch).inline(root);
		const sources = Array.from(root.querySelectorAll('img')).map((img) =>
			img.getAttribute('src'),
		);

		expect(kept).toEqual([]);
		expect(sources).toEqual(['data:image/png;base64,iVBORw==', 'data:image/png;base64,AA']);
		expect(fetch.calls).toEqual(['https://cdn.test/logo.png']);
	});

	it('keeps the URL of an image it can not fetch, and says which', async () => {
		const root = pages(`
			<img src="https://other.test/blocked.png">
			<img src="https://cdn.test/missing.png">
		`);

		const kept = await new ImageInliner(fetcher(['https://other.test/blocked.png'])).inline(
			root,
		);

		expect([...kept].sort()).toEqual([
			'https://cdn.test/missing.png',
			'https://other.test/blocked.png',
		]);
		expect(root.querySelector('img')?.getAttribute('src')).toBe(
			'https://other.test/blocked.png',
		);
	});

	it('fetches an image used twice once', async () => {
		const fetch = fetcher();
		const root = pages('<img src="https://cdn.test/a.png"><img src="https://cdn.test/a.png">');

		await new ImageInliner(fetch).inline(root);

		expect(fetch.calls).toEqual(['https://cdn.test/a.png']);
		expect(root.querySelectorAll('img[src^="data:"]').length).toBe(2);
	});
});
