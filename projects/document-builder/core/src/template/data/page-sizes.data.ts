import { IPageDimensions } from '../interfaces/page-dimensions.interface';

/** Portrait sizes of the standard page formats. */
export const PAGE_SIZES: Readonly<Record<'a4' | 'letter', IPageDimensions>> = {
	a4: { widthMm: 210, heightMm: 297 },
	letter: { widthMm: 215.9, heightMm: 279.4 },
};
