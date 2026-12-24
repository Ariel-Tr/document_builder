import type { IPdfPageSize } from '../interfaces/pdf-page-size.interface.ts';
import { RasterizeError } from './rasterize-error.model.ts';

/** What `pdfinfo -f 1 -l <n>` says about a PDF: its page count and each listed page's size. */
export class PdfInfo {
	private static readonly PAGES = /^Pages:\s+(\d+)\s*$/m;
	private static readonly SIZE = /^Page\s+(\d+)\s+size:\s+([\d.]+)\s+x\s+([\d.]+)\s+pts/gm;
	private static readonly ROTATION = /^Page\s+(\d+)\s+rot:\s+(-?\d+)\s*$/gm;

	readonly pageCount: number;
	private readonly sizes: ReadonlyMap<number, IPdfPageSize>;

	private constructor(pageCount: number, sizes: ReadonlyMap<number, IPdfPageSize>) {
		this.pageCount = pageCount;
		this.sizes = sizes;
	}

	static parse(output: string): PdfInfo {
		const pages = PdfInfo.PAGES.exec(output);

		if (!pages) {
			throw new RasterizeError('The file is not a PDF that can be read.');
		}

		const rotations = new Map<number, number>();

		for (const match of output.matchAll(PdfInfo.ROTATION)) {
			rotations.set(Number(match[1]), Number(match[2]));
		}

		const sizes = new Map<number, IPdfPageSize>();

		for (const match of output.matchAll(PdfInfo.SIZE)) {
			const page = Number(match[1]);
			const width = Number(match[2]);
			const height = Number(match[3]);
			const turned = Math.abs(rotations.get(page) ?? 0) % 180 === 90;

			if (turned) {
				sizes.set(page, { widthPt: height, heightPt: width });
			} else {
				sizes.set(page, { widthPt: width, heightPt: height });
			}
		}

		return new PdfInfo(Number(pages[1]), sizes);
	}

	/** The size of page `page` (from 1). */
	size(page: number): IPdfPageSize {
		const size = this.sizes.get(page);

		if (!size) {
			throw new RasterizeError(`The PDF gives no size for page ${page}.`);
		}

		return size;
	}
}
