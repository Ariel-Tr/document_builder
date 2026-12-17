import { DocumentElement } from '../../elements/model/document-element.model';

/** An element taken off a page, with the position it had, so it can be put back. */
export interface IRemovedElement {
	readonly element: DocumentElement;
	readonly index: number;
}
