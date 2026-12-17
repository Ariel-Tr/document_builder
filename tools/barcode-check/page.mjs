/** Builds the HTML page that decodes every case with the browser's `BarcodeDetector`. */
export function decoderPage(cases) {
	return `<!doctype html>
<meta charset="utf-8">
<pre id="out">pending</pre>
<script>
const cases = ${JSON.stringify(cases)};

async function decode(item, detectors) {
	const image = new Image();
	image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(item.svg);
	await image.decode();

	const canvas = document.createElement('canvas');
	canvas.width = item.width * item.scale;
	canvas.height = Math.max(120, item.height * item.scale);

	const context = canvas.getContext('2d');
	context.imageSmoothingEnabled = false;
	context.drawImage(image, 0, 0, canvas.width, canvas.height);

	const found = await detectors[item.format].detect(canvas);

	if (found.length === 0) {
		return null;
	}

	return found[0].rawValue;
}

(async () => {
	const detectors = {
		qr_code: new BarcodeDetector({ formats: ['qr_code'] }),
		code_128: new BarcodeDetector({ formats: ['code_128'] }),
	};
	const results = [];

	for (const item of cases) {
		const value = await decode(item, detectors);
		results.push({ id: item.id, format: item.format, ok: value === item.expected, decoded: value !== null });
	}

	document.getElementById('out').textContent = JSON.stringify(results);
})().catch((error) => {
	document.getElementById('out').textContent = 'FAILED ' + error;
});
</script>`;
}
