import { IAssetRef, IAssetStore } from 'document-builder/core';

/** An asset store for tests: keeps uploads in memory and records them. */
export class TestAssetStore implements IAssetStore {
	readonly uploads: { readonly id: string; readonly name: string; readonly file: Blob }[] = [];

	async upload(file: Blob, name: string): Promise<IAssetRef> {
		const id = `asset-${this.uploads.length + 1}`;
		this.uploads.push({ id, name, file });

		return { id, name, mimeType: file.type, sizeBytes: file.size };
	}

	async resolveUrl(assetId: string): Promise<string> {
		return `blob:test/${assetId}`;
	}

	async read(assetId: string): Promise<Blob> {
		const upload = this.uploads.find((item) => item.id === assetId);

		if (!upload) {
			throw new Error(`Asset "${assetId}" isn't stored.`);
		}

		return upload.file;
	}
}
