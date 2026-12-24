/** `data:` URLs, which carry a file inside the print HTML so it needs nothing else to print. */
export class DataUrl {
	/** Bytes per `String.fromCharCode` call, small enough for any engine's argument limit. */
	private static readonly CHUNK_SIZE = 0x8000;
	private static readonly FALLBACK_TYPE = 'application/octet-stream';

	/** The whole file as a base64 `data:` URL, typed by `mimeType` or else the blob's own type. */
	static async fromBlob(blob: Blob, mimeType: string = blob.type): Promise<string> {
		const bytes = new Uint8Array(await blob.arrayBuffer());
		const type = mimeType.trim() || DataUrl.FALLBACK_TYPE;

		return `data:${type};base64,${DataUrl.base64(bytes)}`;
	}

	/** Whether `url` already carries its file. */
	static isDataUrl(url: string): boolean {
		return url.trimStart().toLowerCase().startsWith('data:');
	}

	static base64(bytes: Uint8Array): string {
		let binary = '';

		for (let start = 0; start < bytes.length; start += DataUrl.CHUNK_SIZE) {
			binary += String.fromCharCode(...bytes.subarray(start, start + DataUrl.CHUNK_SIZE));
		}

		return btoa(binary);
	}
}
