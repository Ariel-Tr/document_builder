import { IPrintSnapshot } from 'document-builder/core';

/** A PDF from the host's renderer, with the snapshot it was made from. */
export interface IExportedPdf {
	readonly pdf: Blob;
	readonly snapshot: IPrintSnapshot;
}
