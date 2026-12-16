import { IRasterizeOptions } from './rasterize-options.interface';
import { IRasterizedPage } from './rasterized-page.interface';

/** Renders PDF pages to images for PDF import. Optional: without it, only images import. */
export interface IPageRasterizer {
	rasterize(pdf: Blob, options: IRasterizeOptions): Promise<readonly IRasterizedPage[]>;
}
