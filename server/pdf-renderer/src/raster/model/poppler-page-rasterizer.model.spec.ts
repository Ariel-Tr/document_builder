import assert from 'node:assert/strict';
import { existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import type { IProcessResult } from '../../shared/interfaces/process-result.interface.ts';
import { ProcessRunner } from '../../shared/model/process-runner.model.ts';
import type { PopplerTool } from '../types/poppler-tool.type.ts';
import { PopplerPageRasterizer } from './poppler-page-rasterizer.model.ts';
import { PopplerRunner } from './poppler-runner.model.ts';

/** Answers like poppler for a three-page PDF, and records the calls. */
class FakeRunner extends PopplerRunner {
	readonly label = 'poppler (fake)';
	readonly calls: string[] = [];
	workDir = '';

	constructor() {
		super(new ProcessRunner(), 1000);
	}

	protected async exec(
		tool: PopplerTool,
		args: readonly string[],
		workDir: string,
	): Promise<IProcessResult> {
		this.calls.push([tool, ...args].join(' '));
		this.workDir = workDir;

		if (!existsSync(join(workDir, 'input.pdf'))) {
			return { stdout: '', stderr: 'no input', exitCode: 1 };
		}

		if (tool === 'pdfinfo') {
			return {
				stdout: [
					'Pages:          3',
					'Page    1 size: 595.92 x 842.88 pts (A4)',
					'Page    2 size: 841.92 x 594.96 pts',
				].join('\n'),
				stderr: '',
				exitCode: 0,
			};
		}

		writeFileSync(join(workDir, 'page-2.png'), 'png-2');
		writeFileSync(join(workDir, 'page-1.png'), 'png-1');

		return { stdout: '', stderr: '', exitCode: 0 };
	}
}

describe('PopplerPageRasterizer', () => {
	it('renders up to the page limit, in page order, with sizes in mm', async () => {
		const runner = new FakeRunner();
		const pages = await new PopplerPageRasterizer(runner).rasterize(Buffer.from('%PDF'), {
			dpi: 150,
			maxPages: 2,
		});

		assert.deepEqual(
			pages.map((page) => [page.png.toString(), page.widthMm, page.heightMm]),
			[
				['png-1', 210.23, 297.35],
				['png-2', 297.01, 209.89],
			],
		);
		assert.deepEqual(runner.calls, [
			'pdfinfo -f 1 -l 2 input.pdf',
			'pdftoppm -png -r 150 -f 1 -l 2 input.pdf page',
		]);
	});

	it('removes its work folder afterwards', async () => {
		const runner = new FakeRunner();

		await new PopplerPageRasterizer(runner).rasterize(Buffer.from('%PDF'), {
			dpi: 72,
			maxPages: 2,
		});

		assert.equal(existsSync(runner.workDir), false);
	});

	it('names where poppler runs', () => {
		assert.equal(new PopplerPageRasterizer(new FakeRunner()).label, 'poppler (fake)');
	});
});
