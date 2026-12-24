import { IPageDimensions } from '../../template/interfaces/page-dimensions.interface';

/**
 * The paper of the print HTML: one named `@page` per page size, with no margins, so
 * pages of different sizes and orientations print in one PDF. A page element takes its
 * size through `data-print-page="<name>"`.
 */
export class PrintPageLayout {
	private static readonly NAME_PREFIX = 'doc-page-';

	private readonly sizes = new Map<string, IPageDimensions>();
	private readonly names = new Map<string, string>();

	constructor(pages: readonly IPageDimensions[]) {
		for (const page of pages) {
			this.nameOf(page);
		}
	}

	/** How many different page sizes there are. */
	get sizeCount(): number {
		return this.names.size;
	}

	/** The `@page` name for a page of this size. Sizes not given to the constructor are added. */
	nameOf(page: IPageDimensions): string {
		const key = PrintPageLayout.key(page);
		let name = this.names.get(key);

		if (name === undefined) {
			name = `${PrintPageLayout.NAME_PREFIX}${this.names.size + 1}`;
			this.names.set(key, name);
			this.sizes.set(key, page);
		}

		return name;
	}

	/** One `@page` rule per size, and the rule that gives page elements their size. */
	css(): string {
		const rules: string[] = [];

		for (const [key, name] of this.names) {
			const size = this.sizes.get(key);

			if (!size) {
				continue;
			}

			const width = PrintPageLayout.mm(size.widthMm);
			const height = PrintPageLayout.mm(size.heightMm);

			rules.push(`@page ${name} { size: ${width} ${height}; margin: 0; }`);
			rules.push(`[data-print-page="${name}"] { page: ${name}; }`);
		}

		return rules.join('\n');
	}

	/** Sizes within 0.01 mm of each other share one `@page`. */
	private static key(page: IPageDimensions): string {
		return `${PrintPageLayout.round(page.widthMm)}x${PrintPageLayout.round(page.heightMm)}`;
	}

	private static mm(value: number): string {
		return `${PrintPageLayout.round(value)}mm`;
	}

	private static round(value: number): number {
		return Math.round(value * 100) / 100;
	}
}
