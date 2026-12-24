import type { IPdfPrinter } from '../../http/interfaces/pdf-printer.interface.ts';
import type { IBrowser } from '../interfaces/browser.interface.ts';
import { PAGE_READY_SCRIPT } from '../data/page-ready-script.data.ts';
import { PRINT_OPTIONS } from '../data/print-options.data.ts';
import { DevToolsError } from './dev-tools-error.model.ts';

/**
 * Prints HTML to PDF in headless Chrome over the DevTools protocol. Each print gets its
 * own tab: scripts in the HTML are switched off, the page waits for its fonts and
 * images, and each page prints at its own `@page` size. Chrome starts on the first
 * print and starts again if it went away.
 */
export class ChromePrinter implements IPdfPrinter {
	private readonly launch: () => Promise<IBrowser>;
	private readonly timeoutMs: number;
	private browser: Promise<IBrowser> | null = null;

	constructor(launch: () => Promise<IBrowser>, timeoutMs: number) {
		this.launch = launch;
		this.timeoutMs = timeoutMs;
	}

	async print(html: string): Promise<Buffer> {
		const browser = await this.running();
		const cdp = browser.connection;
		const targetId = (await cdp.send('Target.createTarget', { url: 'about:blank' })).string(
			'targetId',
		);
		let timer: ReturnType<typeof setTimeout> | undefined;
		const timeout = new Promise<never>((_, reject) => {
			timer = setTimeout(
				() => reject(new DevToolsError('Printing took too long.')),
				this.timeoutMs,
			);
		});

		try {
			return await Promise.race([this.printInTab(browser, targetId, html), timeout]);
		} finally {
			clearTimeout(timer);
			await cdp.send('Target.closeTarget', { targetId }).catch(() => undefined);
		}
	}

	async close(): Promise<void> {
		const browser = this.browser;

		this.browser = null;

		if (browser) {
			(await browser.catch(() => null))?.close();
		}
	}

	private async printInTab(browser: IBrowser, targetId: string, html: string): Promise<Buffer> {
		const cdp = browser.connection;
		const sessionId = (
			await cdp.send('Target.attachToTarget', { targetId, flatten: true })
		).string('sessionId');

		await cdp.send('Emulation.setScriptExecutionDisabled', { value: true }, sessionId);

		const frameId = (await cdp.send('Page.getFrameTree', {}, sessionId))
			.reply('frameTree')
			.reply('frame')
			.string('id');

		await cdp.send('Page.setDocumentContent', { frameId, html }, sessionId);
		await cdp.send(
			'Runtime.evaluate',
			{ expression: PAGE_READY_SCRIPT, awaitPromise: true, returnByValue: true },
			sessionId,
		);

		const pdf = await cdp.send('Page.printToPDF', PRINT_OPTIONS, sessionId);

		return Buffer.from(pdf.string('data'), 'base64');
	}

	/** The running browser, started now when there is none or it went away. */
	private async running(): Promise<IBrowser> {
		const current = await this.browser?.catch(() => null);

		if (current?.running) {
			return current;
		}

		current?.close();
		this.browser = this.launch();

		try {
			return await this.browser;
		} catch (error) {
			this.browser = null;
			throw error;
		}
	}
}
