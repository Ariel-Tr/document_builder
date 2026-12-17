/** A file the host stored. Templates and documents keep only the `id`. */
export interface IAssetRef {
	readonly id: string;
	readonly name: string;
	readonly mimeType: string;
	readonly sizeBytes: number;
}
