/** A document ready to print: one self-contained HTML file with CSS, fonts and assets inlined. */
export interface IPrintSnapshot {
	readonly html: string;
	/** Suggested PDF title and file name. */
	readonly title: string;
	readonly pageCount: number;
}
