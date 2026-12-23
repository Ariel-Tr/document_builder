import { DocumentPage } from 'document-builder/core';

/** The page under a point on screen, and where its sheet is drawn. */
export interface IPageHit {
	readonly page: DocumentPage;
	readonly sheet: DOMRect;
}
