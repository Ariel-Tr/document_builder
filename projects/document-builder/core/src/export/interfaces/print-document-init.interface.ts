import { PrintPageLayout } from '../model/print-page-layout.model';

/** The parts of a print HTML file. */
export interface IPrintDocumentInit {
	/** The document's title, also the suggested PDF file name. */
	readonly title: string;
	/** BCP 47 language tag, such as `en` or `ar-EG`. */
	readonly lang: string;
	readonly dir: 'ltr' | 'rtl';
	/** The page sizes. */
	readonly layout: PrintPageLayout;
	/** How many pages `body` holds. */
	readonly pageCount: number;
	/** `@font-face` rules, with the font files inlined. */
	readonly fontCss: string;
	/** The plugin's styles for the drawn pages. */
	readonly css: string;
	/** The pages' HTML, one `data-print-page` element per page. */
	readonly body: string;
}
