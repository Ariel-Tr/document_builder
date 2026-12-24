import { FontFaceSource } from './font-face-source.model';
import { UrlInliner } from './url-inliner.model';

/**
 * Writes the `@font-face` rules of the print HTML with the font files inlined. A file
 * that can't be fetched keeps its absolute URL, so the PDF server can try it.
 */
export class FontInliner extends UrlInliner {
	private static readonly FORMAT_TYPES: Readonly<Record<string, string>> = {
		woff2: 'font/woff2',
		woff: 'font/woff',
		truetype: 'font/ttf',
		opentype: 'font/otf',
	};
	private static readonly EXTENSION_FORMATS: Readonly<Record<string, string>> = {
		woff2: 'woff2',
		woff: 'woff',
		ttf: 'truetype',
		otf: 'opentype',
	};

	async inline(faces: readonly FontFaceSource[]): Promise<string> {
		const promises: Promise<string>[] = [];

		for (const face of faces) {
			promises.push(
				this.inlined(face.url).then((dataUrl) => face.toCss(dataUrl ?? face.url)),
			);
		}

		return (await Promise.all(promises)).join('\n');
	}

	/** Font servers often send `application/octet-stream`; the file's format names it better. */
	protected override typeOf(file: Blob, url: string): string {
		if (file.type.startsWith('font/')) {
			return file.type;
		}

		const extension = new URL(url).pathname.split('.').pop()?.toLowerCase() ?? '';
		const format = FontInliner.EXTENSION_FORMATS[extension];

		return FontInliner.FORMAT_TYPES[format ?? ''] ?? file.type;
	}
}
