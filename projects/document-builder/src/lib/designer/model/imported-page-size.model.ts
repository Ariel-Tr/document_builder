import { PAGE_SIZES } from 'document-builder/core';
import { DESIGNER_DEFAULTS } from '../data/designer-defaults.data';
import { IImportedPageSpec } from '../interfaces/imported-page-spec.interface';

/**
 * The page size for an imported image (DESIGN.md §6). An image shaped like A4 or Letter
 * (within 2%) uses that format, portrait or landscape, and is drawn inside it at its own
 * proportions. Anything else becomes a custom page 210 mm wide, with its height from the
 * image's proportions.
 */
export class ImportedPageSize {
	static fromPixels(width: number, height: number): IImportedPageSpec {
		const ratio = Math.max(width, height) / Math.min(width, height);
		let orientation: 'portrait' | 'landscape' = 'portrait';

		if (width > height) {
			orientation = 'landscape';
		}

		for (const format of ['a4', 'letter'] as const) {
			const size = PAGE_SIZES[format];
			const standard = size.heightMm / size.widthMm;

			if (Math.abs(ratio / standard - 1) <= DESIGNER_DEFAULTS.importSizeTolerance) {
				return { format, orientation, customSize: null };
			}
		}

		const widthMm = DESIGNER_DEFAULTS.importPageWidthMm;
		const heightMm = Math.round(((widthMm * height) / width) * 100) / 100;

		return { format: 'custom', orientation: 'portrait', customSize: { widthMm, heightMm } };
	}
}
