/**
 * Reference PDF server for the document builder. Run it with Node 24 (no build, no
 * packages): `npm run server` from the repository root. Settings are environment
 * variables; see `ServerConfig`.
 */
import { ChromeLocator } from './chrome/model/chrome-locator.model.ts';
import { ChromePrinter } from './chrome/model/chrome-printer.model.ts';
import { ChromeProcess } from './chrome/model/chrome-process.model.ts';
import { ServerConfig } from './config/model/server-config.model.ts';
import { PdfRenderServer } from './http/model/pdf-render-server.model.ts';
import { PopplerPageRasterizer } from './raster/model/poppler-page-rasterizer.model.ts';
import { PopplerRunnerFactory } from './raster/model/poppler-runner-factory.model.ts';
import { ExecutableFinder } from './shared/model/executable-finder.model.ts';
import { ProcessRunner } from './shared/model/process-runner.model.ts';

const config = ServerConfig.fromEnv();
const finder = new ExecutableFinder();
const chrome = new ChromeLocator(finder).locate(config.chromePath);
const launchOptions = { noSandbox: config.chromeNoSandbox, timeoutMs: config.timeoutMs };
let printer: ChromePrinter | null = null;

if (chrome !== null) {
	printer = new ChromePrinter(
		() => ChromeProcess.launch(chrome, launchOptions),
		config.timeoutMs,
	);
}

const poppler = await new PopplerRunnerFactory(finder, new ProcessRunner()).detect(
	config.popplerImage,
	config.timeoutMs,
);
let rasterizer: PopplerPageRasterizer | null = null;

if (poppler !== null) {
	rasterizer = new PopplerPageRasterizer(poppler);
}

const server = new PdfRenderServer(config, printer, rasterizer);
const address = await server.listen();

console.log(`PDF server on http://${address.address}:${address.port}`);
console.log(`  Printing:   ${chrome ?? 'off (no Chrome found; set CHROME_PATH)'}`);
console.log(
	`  PDF import: ${rasterizer?.label ?? 'off (install poppler, or run npm run server:poppler)'}`,
);
console.log(`  Origins:    ${config.allowedOrigins.join(', ')}`);

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
	process.once(signal, () => {
		void server.close().then(() => process.exit(0));
	});
}
