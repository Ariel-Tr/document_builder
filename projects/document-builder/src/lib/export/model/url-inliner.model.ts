import { DataUrl } from 'document-builder/core';
import { UrlFetcher } from '../types/url-fetcher.type';

/**
 * Base class of the steps that put files into the print HTML: fetches a URL once and
 * turns it into a data URL. A file that can't be fetched (CORS, network, an error
 * status) gives `null`, and the subclass keeps its URL.
 */
export abstract class UrlInliner {
	private readonly fetcher: UrlFetcher;
	private readonly cache = new Map<string, Promise<string | null>>();

	constructor(fetcher: UrlFetcher = (url) => fetch(url)) {
		this.fetcher = fetcher;
	}

	/** The file at `url` as a data URL, or `null` when it couldn't be fetched. */
	protected inlined(url: string): Promise<string | null> {
		if (DataUrl.isDataUrl(url)) {
			return Promise.resolve(url);
		}

		let pending = this.cache.get(url);

		if (pending === undefined) {
			pending = this.fetchAsDataUrl(url);
			this.cache.set(url, pending);
		}

		return pending;
	}

	/** The MIME type for a fetched file; the response's own type by default. */
	protected typeOf(file: Blob, _url: string): string {
		return file.type;
	}

	private async fetchAsDataUrl(url: string): Promise<string | null> {
		try {
			const response = await this.fetcher(url);

			if (!response.ok) {
				return null;
			}

			const file = await response.blob();

			return await DataUrl.fromBlob(file, this.typeOf(file, url));
		} catch {
			return null;
		}
	}
}
