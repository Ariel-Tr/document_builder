import { DocumentElement } from '../../elements/model/document-element.model';
import { DocumentPage } from '../model/document-page.model';

export interface IElementLocation {
	readonly page: DocumentPage;
	readonly element: DocumentElement;
	readonly index: number;
}
