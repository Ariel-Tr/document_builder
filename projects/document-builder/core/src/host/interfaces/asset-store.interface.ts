import { IAssetRef } from './asset-ref.interface';

/** Where images, imported pages and signatures are stored. Implemented by the host. */
export interface IAssetStore {
	upload(file: Blob, name: string): Promise<IAssetRef>;

	/** A URL the browser can show: an object URL, data URL or signed URL. */
	resolveUrl(assetId: string): Promise<string>;

	/** The file itself, for inlining into the print HTML. */
	read(assetId: string): Promise<Blob>;
}
