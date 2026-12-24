import { IFilledDocumentData, JsonObject } from 'document-builder/core';

/**
 * What a filler opens: a draft the host passes in (`document`), a draft from the document
 * store (`documentId`), or a new document for the latest version of `templateId`, filled
 * with `data`. The first one given wins.
 */
export interface IFillerRequest {
	readonly templateId: string | null;
	readonly data: JsonObject;
	readonly documentId: string | null;
	readonly document: IFilledDocumentData | null;
}
