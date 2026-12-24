import { ICollectedStyles } from './collected-styles.interface';
import { FontUsage } from '../model/font-usage.model';

/** Pages drawn for print, copied out of the host page with everything they need. */
export interface IPrintedPages {
	/** A detached copy of the plugin root; its children are the pages. */
	readonly root: HTMLElement;
	readonly styles: ICollectedStyles;
	readonly fonts: FontUsage;
}
