/** Produces unique IDs for templates, pages, elements and documents. */
export interface IIdGenerator {
	next(): string;
}
