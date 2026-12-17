import { IPageDimensions, PageFormat, PageOrientation } from 'document-builder/core';

/** The format, orientation and size an imported page gets. */
export interface IImportedPageSpec {
	readonly format: PageFormat;
	readonly orientation: PageOrientation;
	readonly customSize: IPageDimensions | null;
}
