import { inject, Injectable, signal } from '@angular/core';
import { IAssetRef } from 'document-builder/core';
import { DOCUMENT_BUILDER_CONFIG } from '../../config/data/document-builder-config.data';

/**
 * Turns asset IDs into URLs the browser can show, through the host's asset store.
 * `url()` is safe to call inside `computed()`: it returns `null` until the URL arrives,
 * then the signal updates.
 */
@Injectable({ providedIn: 'root' })
export class AssetUrlService {
	private readonly store =
		inject(DOCUMENT_BUILDER_CONFIG, { optional: true })?.assetStore ?? null;
	private readonly urls = signal<ReadonlyMap<string, string>>(new Map());
	private readonly requested = new Set<string>();

	/** Whether the host provides an asset store. */
	readonly available = this.store !== null;

	url(assetId: string): string | null {
		const url = this.urls().get(assetId);

		if (url === undefined) {
			this.request(assetId);

			return null;
		}

		return url;
	}

	/** Stores `file` and remembers a local URL for it, so it shows without a round trip. */
	async upload(file: File): Promise<IAssetRef> {
		if (!this.store) {
			throw new Error('No asset store is configured.');
		}

		const ref = await this.store.upload(file, file.name);
		this.remember(ref.id, URL.createObjectURL(file));

		return ref;
	}

	private remember(assetId: string, url: string): void {
		this.requested.add(assetId);
		this.urls.update((urls) => new Map(urls).set(assetId, url));
	}

	private request(assetId: string): void {
		if (!this.store || this.requested.has(assetId)) {
			return;
		}

		this.requested.add(assetId);
		this.store.resolveUrl(assetId).then(
			(url) => this.remember(assetId, url),
			() => this.requested.delete(assetId),
		);
	}
}
