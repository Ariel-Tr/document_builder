export class TemplateNotFoundError extends Error {
	constructor(
		readonly templateId: string,
		readonly version: number | null = null,
	) {
		super(TemplateNotFoundError.describe(templateId, version));
		this.name = 'TemplateNotFoundError';
	}

	private static describe(templateId: string, version: number | null): string {
		if (version === null) {
			return `There is no template "${templateId}".`;
		}

		return `Template "${templateId}" has no version ${version}.`;
	}
}
