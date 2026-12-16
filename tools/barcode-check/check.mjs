/**
 * Checks the QR and Code 128 encoders against an independent decoder: Chrome's
 * built-in `BarcodeDetector`, run headless over the DevTools protocol.
 *
 * Usage (after `npm run build`): node tools/barcode-check/check.mjs
 * Set CHROME_PATH when Chrome isn't in the default macOS location.
 * `BarcodeDetector` is available in Chrome on macOS; other platforms may lack it.
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { code128Cases, qrCases } from './cases.mjs';
import { decoderPage } from './page.mjs';

const CORE_BUNDLE = resolve('dist/document-builder/fesm2022/document-builder-core.mjs');
const CHROME =
	process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const TIMEOUT_MS = 180000;

const core = await import(pathToFileURL(CORE_BUNDLE).href);
const registry = core.BarcodeEncoderRegistry.withBuiltIns();
const svgColours = { color: '#000000', background: '#ffffff' };

const qr = registry.get('qr');
const code128 = registry.get('code128');

const cases = [
	...qrCases(core).map((item) => {
		const symbol = qr.symbol(item.value, item.options);
		const side = symbol.size + qr.quietZone * 2;

		return {
			id: item.id,
			format: 'qr_code',
			expected: item.value,
			width: side,
			height: side,
			scale: Math.max(4, Math.ceil(1000 / side)),
			svg: qr.toSvg(item.value, { ...svgColours, ...item.options }),
		};
	}),
	...code128Cases().map((item) => ({
		id: item.id,
		format: 'code_128',
		expected: item.value,
		width: code128.encode(item.value).width + code128.quietZone * 2,
		height: 1,
		scale: item.scale,
		svg: code128.toSvg(item.value, svgColours),
	})),
];

const workDir = mkdtempSync(join(tmpdir(), 'barcode-check-'));
const pagePath = join(workDir, 'check.html');
writeFileSync(pagePath, decoderPage(cases));

const chrome = spawn(
	CHROME,
	[
		'--headless=new',
		'--disable-gpu',
		'--remote-debugging-port=0',
		`--user-data-dir=${join(workDir, 'profile')}`,
		pathToFileURL(pagePath).href,
	],
	{ stdio: ['ignore', 'ignore', 'pipe'] },
);

try {
	const results = await readResults(chrome);
	const failed = results.filter((result) => !result.ok);

	console.log(`${results.length} barcodes checked, ${failed.length} failed.`);

	for (const result of failed) {
		console.log(`  FAIL ${result.format} ${result.id} (decoded: ${result.decoded})`);
	}

	process.exitCode = Number(failed.length > 0);
} finally {
	const exited = new Promise((done) => chrome.once('exit', done));
	chrome.kill();
	await exited;
	rmSync(workDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}

async function readResults(browser) {
	const port = await devToolsPort(browser);
	const target = await pageTarget(port);
	const socket = new WebSocket(target.webSocketDebuggerUrl);
	const replies = new Map();
	let nextId = 1;

	await new Promise((done) => socket.addEventListener('open', done));
	socket.addEventListener('message', (event) => {
		const message = JSON.parse(event.data);
		replies.get(message.id)?.(message);
		replies.delete(message.id);
	});

	const evaluate = (expression) =>
		new Promise((done) => {
			const id = nextId++;
			replies.set(id, (message) => done(message.result?.result?.value));
			socket.send(
				JSON.stringify({
					id,
					method: 'Runtime.evaluate',
					params: { expression, returnByValue: true },
				}),
			);
		});

	const started = Date.now();

	try {
		while (Date.now() - started < TIMEOUT_MS) {
			await delay(500);

			const text = await evaluate("document.getElementById('out')?.textContent ?? 'pending'");

			if (text.startsWith('FAILED')) {
				throw new Error(text);
			}

			if (text !== 'pending') {
				return JSON.parse(text);
			}
		}

		throw new Error('Timed out waiting for the decoder page.');
	} finally {
		socket.close();
	}
}

function devToolsPort(browser) {
	return new Promise((done, fail) => {
		let output = '';
		const timer = setTimeout(
			() => fail(new Error(`Chrome didn't start. Set CHROME_PATH (tried ${CHROME}).`)),
			20000,
		);

		browser.on('error', fail);
		browser.stderr.on('data', (chunk) => {
			output += chunk;

			const match = /DevTools listening on ws:\/\/[^:]+:(\d+)\//.exec(output);

			if (match) {
				clearTimeout(timer);
				done(match[1]);
			}
		});
	});
}

async function pageTarget(port) {
	for (let attempt = 0; attempt < 40; attempt++) {
		const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
		const page = targets.find(
			(target) => target.type === 'page' && target.url.startsWith('file:'),
		);

		if (page) {
			return page;
		}

		await delay(250);
	}

	throw new Error('Chrome opened no page.');
}

function delay(ms) {
	return new Promise((done) => setTimeout(done, ms));
}
