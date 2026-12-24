import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { IBrowser } from '../interfaces/browser.interface.ts';
import type { IDevToolsClient } from '../interfaces/dev-tools-client.interface.ts';
import { ChromePrinter } from './chrome-printer.model.ts';
import { DevToolsReply } from './dev-tools-reply.model.ts';

/** A browser whose DevTools connection answers from a script, and records the commands. */
class FakeBrowser implements IBrowser {
	readonly calls: string[] = [];
	running = true;
	closed = false;
	readonly connection: IDevToolsClient;

	constructor(answers: Readonly<Record<string, unknown>>, hang: string | null = null) {
		const calls = this.calls;

		this.connection = {
			send: (method: string): Promise<DevToolsReply> => {
				calls.push(method);

				if (method === hang) {
					return new Promise(() => undefined);
				}

				return Promise.resolve(new DevToolsReply(answers[method] ?? {}));
			},
		};
	}

	close(): void {
		this.closed = true;
		this.running = false;
	}
}

describe('ChromePrinter', () => {
	const ANSWERS = {
		'Target.createTarget': { targetId: 't-1' },
		'Target.attachToTarget': { sessionId: 's-1' },
		'Page.getFrameTree': { frameTree: { frame: { id: 'f-1' } } },
		'Page.printToPDF': { data: Buffer.from('%PDF-1.7').toString('base64') },
	};

	it('prints in a new tab with scripts off, after the page is ready, then closes the tab', async () => {
		const browser = new FakeBrowser(ANSWERS);
		const printer = new ChromePrinter(async () => browser, 1000);

		const pdf = await printer.print('<p>Hello</p>');

		assert.equal(pdf.toString(), '%PDF-1.7');
		assert.deepEqual(browser.calls, [
			'Target.createTarget',
			'Target.attachToTarget',
			'Emulation.setScriptExecutionDisabled',
			'Page.getFrameTree',
			'Page.setDocumentContent',
			'Runtime.evaluate',
			'Page.printToPDF',
			'Target.closeTarget',
		]);
	});

	it('starts Chrome once, and again after it went away', async () => {
		const browsers: FakeBrowser[] = [];
		const printer = new ChromePrinter(async () => {
			const browser = new FakeBrowser(ANSWERS);
			browsers.push(browser);

			return browser;
		}, 1000);

		await printer.print('a');
		await printer.print('b');
		assert.equal(browsers.length, 1);

		browsers[0].running = false;
		await printer.print('c');
		assert.equal(browsers.length, 2);

		await printer.close();
		assert.equal(browsers[1].closed, true);
	});

	it('gives up on a page that takes too long, and still closes its tab', async () => {
		const browser = new FakeBrowser(ANSWERS, 'Runtime.evaluate');
		const printer = new ChromePrinter(async () => browser, 20);

		await assert.rejects(printer.print('<img src="https://slow.test/a.png">'), /took too long/);
		assert.equal(browser.calls.at(-1), 'Target.closeTarget');
	});
});
