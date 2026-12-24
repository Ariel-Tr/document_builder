import {
	IAssetStore,
	IDeviceConfirmationProvider,
	IDocumentStore,
	IPageRasterizer,
	IPdfRenderer,
	ITemplateStore,
} from 'document-builder/core';
import { TranslationDictionary } from '../../i18n/types/translation-dictionary.type';
import { ThemeMode } from '../../theme/types/theme-mode.type';
import { IElementRegistration } from './element-registration.interface';
import { IUploadConfig } from './upload-config.interface';

/** Options the host app passes to `provideDocumentBuilder()`. */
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
	/** Where templates are saved. The designer and the filler need it. */
	readonly templateStore?: ITemplateStore;
	/**
	 * Where filled documents are kept, drafts included. With it the filler saves drafts
	 * automatically and can resume one; without it a document is only handed to the host
	 * when it is completed.
	 */
	readonly documentStore?: IDocumentStore;
	/**
	 * Confirms signers with the device's fingerprint, face or PIN unlock (WebAuthn), for
	 * signatures set to Preferred or Required. Real proof needs the host's server.
	 */
	readonly deviceConfirmation?: IDeviceConfirmationProvider;
	/** Where images, imported pages and signatures are stored. Without it, image upload is off. */
	readonly assetStore?: IAssetStore;
	/** Size limit for uploads. Every upload is also checked to be a format the plugin accepts. */
	readonly uploads?: IUploadConfig;
	/**
	 * Turns the print HTML of a filled document into a PDF, usually on the host's server.
	 * With it the filler offers Download PDF once a document is completed.
	 */
	readonly pdfRenderer?: IPdfRenderer;
	/** Renders PDF pages to images, which switches on PDF import in the designer. */
	readonly pageRasterizer?: IPageRasterizer;
	/** Host-defined element types, added to the built-in ones. */
	readonly elements?: readonly IElementRegistration[];
	/** Most pages a template may have. A template can set a lower limit. Defaults to no limit. */
	readonly pageLimit?: number | null;
}
