/** A template in a list: its latest version only. */
export interface ITemplateSummary {
	readonly id: string;
	readonly name: string;
	readonly latestVersion: number;
	/** ISO timestamp of the latest version. */
	readonly updatedAt: string;
}
