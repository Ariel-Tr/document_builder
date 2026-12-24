import {
	DocumentTemplate,
	FilledDocument,
	IValueContext,
	PrintPageLayout,
} from 'document-builder/core';

/** What to draw for print: a filled document with the template version it was filled from. */
export interface IPrintRequest {
	readonly template: DocumentTemplate;
	readonly document: FilledDocument;
	readonly context: IValueContext;
	readonly layout: PrintPageLayout;
}
