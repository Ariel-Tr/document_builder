import { DocumentPage } from '../model/document-page.model';

export interface IRemovedPage {
	readonly page: DocumentPage;
	readonly index: number;
}
