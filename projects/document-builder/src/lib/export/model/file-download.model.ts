/** Saves a file from the browser, as if the user had followed a download link. */
export class FileDownload {
	/** Characters file systems refuse, and control characters. */
	private static readonly UNSAFE = /[\\/:*?"<>|\u0000-\u001f]+/g;
	/** Long enough for the browser to start the download before the URL goes. */
	private static readonly REVOKE_DELAY_MS = 1000;

	private readonly document: Document;

	constructor(document: Document) {
		this.document = document;
	}

	/** A file name from a title: no characters file systems refuse, `fallback` when nothing is left. */
	static fileName(title: string, extension: string, fallback: string): string {
		const name = title.replace(FileDownload.UNSAFE, ' ').replace(/\s+/g, ' ').trim();

		return `${name || fallback}.${extension}`;
	}

	save(file: Blob, fileName: string): void {
		const url = URL.createObjectURL(file);
		const link = this.document.createElement('a');

		link.href = url;
		link.download = fileName;
		link.hidden = true;
		this.document.body.append(link);
		link.click();
		link.remove();
		setTimeout(() => URL.revokeObjectURL(url), FileDownload.REVOKE_DELAY_MS);
	}
}
