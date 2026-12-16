/**
 * A rectangle in percent of its page, measured from the page's top-left corner.
 * `{ x: 10, y: 20, width: 50, height: 5 }` starts 10% from the left and 20% from the top.
 */
export interface IBox {
	readonly x: number;
	readonly y: number;
	readonly width: number;
	readonly height: number;
}
