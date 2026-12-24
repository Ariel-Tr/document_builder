import { DocumentElement } from './document-element.model';

/**
 * The order keyboard focus moves through a page's elements. Reading order runs top-left
 * to bottom-right; elements whose tops are within `ROW_TOLERANCE` percent count as one
 * row. Like HTML `tabindex`, elements with a tab order number come first.
 */
export class TabOrder {
	static readonly ROW_TOLERANCE = 1;

	/** Elements by row, then from the left. */
	static readingOrder<E extends DocumentElement>(elements: readonly E[]): E[] {
		return [...elements].sort((a, b) => {
			const dy = a.box.y - b.box.y;

			if (Math.abs(dy) > TabOrder.ROW_TOLERANCE) {
				return dy;
			}

			return a.box.x - b.box.x;
		});
	}

	/**
	 * The filler's tab sequence for one page: the elements `includes` accepts (fillable
	 * ones by default), those with a `tabOrder` number first (lowest first, ties in reading
	 * order), then the rest in reading order.
	 */
	static sequence<E extends DocumentElement>(
		elements: readonly E[],
		includes: (element: E) => boolean = (element) => element.isFillable(),
	): E[] {
		const reading = TabOrder.readingOrder(elements.filter(includes));
		const numbered = reading
			.filter((element) => element.common.tabOrder !== null)
			.sort((a, b) => (a.common.tabOrder ?? 0) - (b.common.tabOrder ?? 0));

		return [...numbered, ...reading.filter((element) => element.common.tabOrder === null)];
	}
}
