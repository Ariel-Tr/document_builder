import { IAssetRef, IAssetStore } from 'document-builder/core';

/**
 * An `IAssetStore` that keeps files in memory and shows them through object URLs.
 * Enough for the demo; a real host uploads to its own storage.
 */
export class MemoryAssetStore implements IAssetStore {
	private readonly files = new Map<string, Blob>();
	private readonly urls = new Map<string, string>();

	async upload(file: Blob, name: string): Promise<IAssetRef> {
		const id = crypto.randomUUID();
		this.files.set(id, file);

		return { id, name, mimeType: file.type, sizeBytes: file.size };
	}

	async resolveUrl(assetId: string): Promise<string> {
		const known = this.urls.get(assetId);

		if (known) {
			return known;
		}

		const url = URL.createObjectURL(await this.read(assetId));
		this.urls.set(assetId, url);

		return url;
	}

	async read(assetId: string): Promise<Blob> {
		const file = this.files.get(assetId);

		if (!file) {
			throw new Error(`Asset "${assetId}" isn't stored.`);
		}

		return file;
	}
}
