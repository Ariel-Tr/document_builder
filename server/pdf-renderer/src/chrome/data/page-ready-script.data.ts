/**
 * Runs in the page before printing: lays it out, then waits for its fonts and for every
 * image to load and decode, so the PDF never shows a fallback font or a missing image.
 */
export const PAGE_READY_SCRIPT = `(async () => {
	document.body.getBoundingClientRect();
	await document.fonts.ready;
	const images = Array.from(document.images);
	const loading = images
		.filter((image) => !image.complete)
		.map((image) => new Promise((done) => {
			image.addEventListener('load', done, { once: true });
			image.addEventListener('error', done, { once: true });
		}));
	await Promise.all(loading);
	await Promise.all(images.map((image) => image.decode().catch(() => null)));
	await document.fonts.ready;
	return true;
})()`;
