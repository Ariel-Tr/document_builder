import { ITemplateData } from '../../template/interfaces/template-data.interface';
import { ITemplateSummary } from '../../template/interfaces/template-summary.interface';
import { ITemplateVersionInfo } from '../../template/interfaces/template-version-info.interface';
import { ITemplateStore } from '../interfaces/template-store.interface';
import { TemplateNotFoundError } from './template-not-found-error.model';

/** An `ITemplateStore` that keeps everything in memory. For tests and prototypes. */
export class MemoryTemplateStore implements ITemplateStore {
	private readonly templates = new Map<string, { data: string; info: ITemplateVersionInfo }[]>();

	constructor(private readonly now: () => Date = () => new Date()) {}

	async save(data: ITemplateData): Promise<ITemplateVersionInfo> {
		const versions = this.templates.get(data.id) ?? [];
		const info: ITemplateVersionInfo = {
			templateId: data.id,
			version: versions.length + 1,
			name: data.name,
			savedAt: this.now().toISOString(),
		};

		versions.push({ data: JSON.stringify({ ...data, version: info.version }), info });
		this.templates.set(data.id, versions);

		return info;
	}

	async load(templateId: string, version?: number): Promise<unknown> {
		const versions = this.templates.get(templateId);

		if (!versions) {
			throw new TemplateNotFoundError(templateId);
		}

		const stored = versions[(version ?? versions.length) - 1];

		if (!stored) {
			throw new TemplateNotFoundError(templateId, version ?? null);
		}

		return JSON.parse(stored.data);
	}

	async list(): Promise<readonly ITemplateSummary[]> {
		return [...this.templates.values()].map((versions) => {
			const latest = versions[versions.length - 1].info;

			return {
				id: latest.templateId,
				name: latest.name,
				latestVersion: latest.version,
				updatedAt: latest.savedAt,
			};
		});
	}

	async versions(templateId: string): Promise<readonly ITemplateVersionInfo[]> {
		const versions = this.templates.get(templateId);

		if (!versions) {
			throw new TemplateNotFoundError(templateId);
		}

		return versions.map((stored) => stored.info);
	}
}
