import { DocumentElement } from '../../elements/model/document-element.model';
import { PageFormat } from '../types/page-format.type';
import { PageOrientation } from '../types/page-orientation.type';
import { IPageDimensions } from './page-dimensions.interface';

export interface IPageInit {
	readonly id: string;
	readonly format?: PageFormat;
	readonly orientation?: PageOrientation;
	readonly customSize?: IPageDimensions | null;
	readonly backgroundAssetId?: string | null;
	readonly elements?: readonly DocumentElement[];
}
