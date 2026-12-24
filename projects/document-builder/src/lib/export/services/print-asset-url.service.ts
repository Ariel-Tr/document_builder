import { inject, Injectable, signal } from '@angular/core';
import { DataUrl, IAssetRef } from 'document-builder/core';
import { AssetUrlService } from '../../assets/services/asset-url.service';
import { DOCUMENT_BUILDER_CONFIG } from '../../config/data/document-builder-config.data';

/**
 * Stands in for `AssetUrlService` while pages are drawn for print: every asset a view
 * asks for is read through `IAssetStore.read()` and given as a data URL, so the print
 * HTML carries its images and signatures. `settle()` waits for the reads.
 */
@Injectable()
export class PrintAssetUrlService extends AssetUrlService {
	private readonly assetStore =
		inject(DOCUMENT_BUILDER_CONFIG, { optional: true })?.assetStore ?? null;
	private readonly dataUrls = signal<ReadonlyMap<string, string>>(new Map());
	private readonly reads = new Map<string, Promise<void>>();
	private readonly failedIds = new Set<string>();

	/** Assets that couldn't be read. */
	get failures(): readonly string[] {
		return [...this.failedIds];
	}

	override url(assetId: string): string | null {
		const url = this.dataUrls().get(assetId);

		if (url === undefined) {
			this.read(assetId);

			return null;
		}

		return url;
	}

	override upload(_file: File): Promise<IAssetRef> {
		return Promise.reject(new Error('Pages drawn for print never upload.'));
	}

	/** Waits for every read asked for so far. Resolves `true` when there were any. */
	async settle(): Promise<boolean> {
		const pending = [...this.reads.values()];

		if (pending.length === 0) {
			return false;
		}

		this.reads.clear();
		await Promise.all(pending);

		return true;
	}

	private read(assetId: string): void {
		const store = this.assetStore;

		if (!store || this.reads.has(assetId) || this.failedIds.has(assetId)) {
			return;
		}

		this.reads.set(
			assetId,
			store
				.read(assetId)
				.then((file) => DataUrl.fromBlob(file))
				.then(
					(url) => this.dataUrls.update((urls) => new Map(urls).set(assetId, url)),
					() => {
						this.failedIds.add(assetId);
					},
				),
		);
	}
}
