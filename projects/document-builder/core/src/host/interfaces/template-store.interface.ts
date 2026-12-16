import { ITemplateData } from '../../template/interfaces/template-data.interface';
import { ITemplateSummary } from '../../template/interfaces/template-summary.interface';
import { ITemplateVersionInfo } from '../../template/interfaces/template-version-info.interface';

/** Where templates are saved. Implemented by the host. Saved versions never change. */
export interface ITemplateStore {
	/**
	 * Saves `data` as a new version: the template's latest version plus 1, or 1 for a new
	 * template. Store it with `version` set to that number.
	 */
	save(data: ITemplateData): Promise<ITemplateVersionInfo>;

	/** The stored JSON of one version, or of the latest when `version` is left out. */
	load(templateId: string, version?: number): Promise<unknown>;

	/** Every template, at its latest version. */
	list(): Promise<readonly ITemplateSummary[]>;

	/** Every saved version of one template, oldest first. */
	versions(templateId: string): Promise<readonly ITemplateVersionInfo[]>;
}
