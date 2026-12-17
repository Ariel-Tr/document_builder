import { ITemplateStore } from '../../host/interfaces/template-store.interface';
import { ITemplateSummary } from '../interfaces/template-summary.interface';
import { ITemplateVersionInfo } from '../interfaces/template-version-info.interface';
import { DocumentTemplate } from './document-template.model';
import { TemplateSerializer } from './template-serializer.model';

/** Saves and loads templates through the host's store. Every save is a new, immutable version. */
export class TemplateRepository {
	constructor(
		private readonly store: ITemplateStore,
		private readonly serializer: TemplateSerializer,
	) {}

	async save(template: DocumentTemplate): Promise<ITemplateVersionInfo> {
		const info = await this.store.save(this.serializer.toData(template));
		template.markSaved(info.version);

		return info;
	}

	/** Loads, migrates and checks one version (the latest when `version` is left out). */
	async load(templateId: string, version?: number): Promise<DocumentTemplate> {
		return this.serializer.fromData(await this.store.load(templateId, version));
	}

	/** Saves an old version again as the newest version, and returns it. */
	async restore(templateId: string, version: number): Promise<DocumentTemplate> {
		const template = await this.load(templateId, version);
		await this.save(template);

		return template;
	}

	list(): Promise<readonly ITemplateSummary[]> {
		return this.store.list();
	}

	versions(templateId: string): Promise<readonly ITemplateVersionInfo[]> {
		return this.store.versions(templateId);
	}
}
