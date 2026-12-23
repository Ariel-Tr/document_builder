import { Box, Command, DocumentPage } from 'document-builder/core';

/** Where a clicked palette item goes, and the page to add first when it starts a new one. */
export interface IStackSpot {
	readonly page: DocumentPage;
	readonly box: Box;
	/** Adds `page` when it isn't on the template yet; empty otherwise. */
	readonly commands: readonly Command[];
}
