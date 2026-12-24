import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { IRasterOptions } from '../interfaces/raster-options.interface.ts';
import type { IRasterPage } from '../interfaces/raster-page.interface.ts';
import { PageRasterizer } from './page-rasterizer.model.ts';
import { PdfInfo } from './pdf-info.model.ts';
import type { PopplerRunner } from './poppler-runner.model.ts';

/**
 * Renders PDF pages with poppler: `pdfinfo` for the page sizes, `pdftoppm` for PNGs at
 * the requested resolution.
 */
export class PopplerPageRasterizer extends PageRasterizer {
	private static readonly OUTPUT_PREFIX = 'page';
	private static readonly OUTPUT_FILE = /^page-(\d+)\.png$/;

	private readonly runner: PopplerRunner;

	constructor(runner: PopplerRunner) {
		super();
		this.runner = runner;
	}

	get label(): string {
		return this.runner.label;
	}

	protected async render(
		workDir: string,
		options: IRasterOptions,
	): Promise<readonly IRasterPage[]> {
		const input = PageRasterizer.INPUT_FILE;
		// pdfinfo lists the sizes of pages 1 to the limit, or to the last page if sooner.
		const pages = ['-f', '1', '-l', String(options.maxPages)];
		const info = PdfInfo.parse(await this.runner.run('pdfinfo', [...pages, input], workDir));

		if (info.pageCount < 1) {
			return [];
		}

		await this.runner.run(
			'pdftoppm',
			[
				'-png',
				'-r',
				String(options.dpi),
				...pages,
				input,
				PopplerPageRasterizer.OUTPUT_PREFIX,
			],
			workDir,
		);

		const images = await PopplerPageRasterizer.outputFiles(workDir);
		const promises: Promise<IRasterPage>[] = [];

		for (const [page, file] of images) {
			const size = info.size(page);

			promises.push(
				readFile(join(workDir, file)).then((png) => ({
					png,
					widthMm: PageRasterizer.pointsToMm(size.widthPt),
					heightMm: PageRasterizer.pointsToMm(size.heightPt),
				})),
			);
		}

		return Promise.all(promises);
	}

	/** `pdftoppm` pads page numbers to the page count's width (`page-01.png`); in page order. */
	private static async outputFiles(workDir: string): Promise<readonly [number, string][]> {
		const files: [number, string][] = [];

		for (const file of await readdir(workDir)) {
			const match = PopplerPageRasterizer.OUTPUT_FILE.exec(file);

			if (match) {
				files.push([Number(match[1]), file]);
			}
		}

		return files.sort((a, b) => a[0] - b[0]);
	}
}
