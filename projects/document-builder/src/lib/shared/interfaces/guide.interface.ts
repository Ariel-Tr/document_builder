/** An alignment guide across the page: a vertical line (`x`) or a horizontal one (`y`), in mm. */
export interface IGuide {
	readonly axis: 'x' | 'y';
	readonly position: number;
}
