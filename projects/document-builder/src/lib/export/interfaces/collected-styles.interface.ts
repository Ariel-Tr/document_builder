import { FontFaceSource } from '../model/font-face-source.model';

/** The CSS the drawn pages need, and every font file the page's stylesheets declare. */
export interface ICollectedStyles {
	readonly css: string;
	readonly fontFaces: readonly FontFaceSource[];
}
