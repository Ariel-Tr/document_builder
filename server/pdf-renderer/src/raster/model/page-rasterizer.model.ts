import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { IRasterOptions } from '../interfaces/raster-options.interface.ts';
import type { IRasterPage } from '../interfaces/raster-page.interface.ts';

/**
 * Base class of the PDF page renderers behind `POST /rasterize`. It owns the work
 * folder: the PDF is written to `input.pdf` there, a subclass renders the pages, and
 * the folder is removed afterwards whatever happened.
 */
export abstract class PageRasterizer {
	static readonly INPUT_FILE = 'input.pdf';
	private static readonly MM_PER_POINT = 25.4 / 72;

	/** What renders the pages, for the health check, such as "poppler (docker)". */
	abstract readonly label: string;

	async rasterize(pdf: Buffer, options: IRasterOptions): Promise<readonly IRasterPage[]> {
		const workDir = await mkdtemp(join(tmpdir(), 'document-builder-raster-'));

		try {
			await writeFile(join(workDir, PageRasterizer.INPUT_FILE), pdf);

			return await this.render(workDir, options);
		} finally {
			await rm(workDir, { recursive: true, force: true });
		}
	}

	/** Renders `input.pdf` in `workDir`. */
	protected abstract render(
		workDir: string,
		options: IRasterOptions,
	): Promise<readonly IRasterPage[]>;

	protected static pointsToMm(points: number): number {
		return Math.round(points * PageRasterizer.MM_PER_POINT * 100) / 100;
	}
}
