import { FILE_HEADERS } from '../data/file-headers.data';

/** Builds files for upload tests: the right header for a format, padded to a size. */
export class TestFile {
	static of(format: keyof typeof FILE_HEADERS, name: string, type: string, sizeBytes = 64): File {
		const bytes = new Uint8Array(Math.max(sizeBytes, FILE_HEADERS[format].length));
		bytes.set(FILE_HEADERS[format]);

		return new File([bytes], name, { type });
	}
}
