import { IAssetStore, IPageRasterizer, ITemplateStore } from 'document-builder/core';
import { TranslationDictionary } from '../../i18n/types/translation-dictionary.type';
import { ThemeMode } from '../../theme/types/theme-mode.type';
import { IElementRegistration } from './element-registration.interface';

/**
 * Options the host app passes to `provideDocumentBuilder()`.
 * Later phases add the document store, PDF renderer and device confirmation.
 */
export interface IDocumentBuilderConfig {
	/** Colour mode for every plugin view. Defaults to `system`. */
	readonly theme?: ThemeMode;
	/** BCP 47 locale tag such as `en`, `en-GB` or `ar-EG`. Defaults to `en`. */
	readonly locale?: string;
	/**
	 * Extra languages and overrides, keyed by language (`de`) or full locale (`de-CH`) tag.
	 * A key under `en` overrides the built-in English text. Missing keys fall back to English.
	 */
	readonly translations?: Readonly<Record<string, TranslationDictionary>>;
	/** Where templates are saved. The designer needs it. */
	readonly templateStore?: ITemplateStore;
	/** Where images, imported pages and signatures are stored. Without it, image upload is off. */
	readonly assetStore?: IAssetStore;
	/** Renders PDF pages to images, which switches on PDF import in the designer. */
	readonly pageRasterizer?: IPageRasterizer;
	/** Host-defined element types, added to the built-in ones. */
	readonly elements?: readonly IElementRegistration[];
	/** Most pages a template may have. A template can set a lower limit. Defaults to no limit. */
	readonly pageLimit?: number | null;
}
