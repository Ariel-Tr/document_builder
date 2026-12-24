import { DocumentTemplate, FilledDocument } from 'document-builder/core';

/** A document and the template version it is pinned to, ready to fill. */
export interface IOpenedDocument {
	readonly template: DocumentTemplate;
	readonly document: FilledDocument;
}
