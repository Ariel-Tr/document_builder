/** One saved version of a template. */
export interface ITemplateVersionInfo {
	readonly templateId: string;
	readonly version: number;
	readonly name: string;
	/** ISO timestamp. */
	readonly savedAt: string;
}
