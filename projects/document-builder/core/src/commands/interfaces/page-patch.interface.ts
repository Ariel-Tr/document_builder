import { IPageDimensions } from '../../template/interfaces/page-dimensions.interface';
import { PageFormat } from '../../template/types/page-format.type';
import { PageOrientation } from '../../template/types/page-orientation.type';

export interface IPagePatch {
	readonly format?: PageFormat;
	readonly customSize?: IPageDimensions | null;
	readonly orientation?: PageOrientation;
	readonly backgroundAssetId?: string | null;
}
