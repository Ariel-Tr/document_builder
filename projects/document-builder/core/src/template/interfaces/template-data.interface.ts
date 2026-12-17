import { IElementData } from '../../elements/interfaces/element-data.interface';
import { IPageData } from './page-data.interface';

/** A template as saved by a `TemplateStore`. */
export interface ITemplateData {
	/** Format version; see `DOCUMENT_SCHEMA_VERSION`. */
	readonly schemaVersion: number;
	readonly id: string;
	readonly name: string;
	/** Saved version this was loaded from, or 0 if never saved. */
	readonly version: number;
	/** Lower page limit for this template; the host's limit still applies. */
	readonly pageLimit: number | null;
	readonly pages: readonly IPageData[];
	readonly watermarks: readonly IElementData[];
}
