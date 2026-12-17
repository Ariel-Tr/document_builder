import { IElementData } from '../../elements/interfaces/element-data.interface';
import { PageFormat } from '../types/page-format.type';
import { PageOrientation } from '../types/page-orientation.type';
import { IPageDimensions } from './page-dimensions.interface';

/** A page as saved in a template. Elements are listed back to front. */
export interface IPageData {
	readonly id: string;
	readonly format: PageFormat;
	readonly orientation: PageOrientation;
	/** Size of a `custom` page. */
	readonly customSize: IPageDimensions | null;
	/** Imported page shown as a locked background. */
	readonly backgroundAssetId: string | null;
	readonly elements: readonly IElementData[];
}
