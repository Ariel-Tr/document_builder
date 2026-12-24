import { DataUrl } from 'document-builder/core';
import { UrlInliner } from './url-inliner.model';

/**
 * Inlines the images on the drawn pages that aren't data URLs yet: image URLs from the
 * host's data. One that can't be fetched keeps its URL, so the PDF server can try it.
 */
export class ImageInliner extends UrlInliner {
	/** Inlines every image under `root`. Returns the URLs that stayed as they were. */
	async inline(root: ParentNode): Promise<readonly string[]> {
		const kept = new Set<string>();
		const images = Array.from(root.querySelectorAll('img[src]'));
		const promises: Promise<void>[] = [];

		for (const image of images) {
			const url = image.getAttribute('src') ?? '';

			if (url.trim() === '' || DataUrl.isDataUrl(url)) {
				continue;
			}

			promises.push(
				this.inlined(url).then((dataUrl) => {
					if (dataUrl === null) {
						kept.add(url);
					} else {
						image.setAttribute('src', dataUrl);
					}
				}),
			);
		}

		await Promise.all(promises);

		return [...kept];
	}
}
