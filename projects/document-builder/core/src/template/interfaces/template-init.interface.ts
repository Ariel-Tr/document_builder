import { WatermarkElement } from '../../elements/model/watermark-element.model';
import { DocumentPage } from '../model/document-page.model';

export interface ITemplateInit {
	readonly id: string;
	readonly name: string;
	readonly version?: number;
	readonly pageLimit?: number | null;
	readonly pages: readonly DocumentPage[];
	readonly watermarks?: readonly WatermarkElement[];
}
