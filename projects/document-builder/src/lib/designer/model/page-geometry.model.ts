import { Box, DocumentPage, IBox, IElementCommon } from 'document-builder/core';
import { IPoint } from '../interfaces/point.interface';
import { IRect } from '../interfaces/rect.interface';

/**
 * Converts between the model's units (percent of the page) and millimetres, which the
 * designer uses for snapping, nudging and the properties panel.
 */
export class PageGeometry {
	constructor(
		readonly widthMm: number,
		readonly heightMm: number,
	) {}

	static of(page: DocumentPage): PageGeometry {
		const size = page.dimensions;

		return new PageGeometry(size.widthMm, size.heightMm);
	}

	toRect(box: IBox): IRect {
		return {
			x: (box.x / 100) * this.widthMm,
			y: (box.y / 100) * this.heightMm,
			width: (box.width / 100) * this.widthMm,
			height: (box.height / 100) * this.heightMm,
		};
	}

	toBox(rect: IRect): Box {
		return new Box(
			(rect.x / this.widthMm) * 100,
			(rect.y / this.heightMm) * 100,
			(rect.width / this.widthMm) * 100,
			(rect.height / this.heightMm) * 100,
		);
	}

	/** The whole page. */
	get rect(): IRect {
		return { x: 0, y: 0, width: this.widthMm, height: this.heightMm };
	}

	/** `rect` moved inside the page, shrunk first if it is larger than the page. */
	clamp(rect: IRect): IRect {
		return PageGeometry.fit(rect, this.rect);
	}

	/**
	 * Where an element has to stay: inside its movable area while the filler may move it
	 * (DESIGN.md §8), otherwise on the page.
	 */
	boundsOf(common: IElementCommon): IRect {
		if (common.fillerMovable && common.movableArea) {
			return this.toRect(common.movableArea);
		}

		return this.rect;
	}

	/** `rect` moved inside `bounds`, shrunk first if it is larger. */
	static fit(rect: IRect, bounds: IRect): IRect {
		const width = Math.min(rect.width, bounds.width);
		const height = Math.min(rect.height, bounds.height);

		return {
			x: Math.min(Math.max(rect.x, bounds.x), bounds.x + bounds.width - width),
			y: Math.min(Math.max(rect.y, bounds.y), bounds.y + bounds.height - height),
			width,
			height,
		};
	}

	/** Whether `inner` lies inside `outer`, allowing for the rounding of stored boxes. */
	static contains(outer: IRect, inner: IRect): boolean {
		const slack = 0.01;

		return (
			inner.x >= outer.x - slack &&
			inner.y >= outer.y - slack &&
			inner.x + inner.width <= outer.x + outer.width + slack &&
			inner.y + inner.height <= outer.y + outer.height + slack
		);
	}

	static center(rect: IRect): IPoint {
		return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
	}

	/** The smallest rectangle around every rect in `rects`. */
	static union(rects: readonly IRect[]): IRect {
		const left = Math.min(...rects.map((rect) => rect.x));
		const top = Math.min(...rects.map((rect) => rect.y));
		const right = Math.max(...rects.map((rect) => rect.x + rect.width));
		const bottom = Math.max(...rects.map((rect) => rect.y + rect.height));

		return { x: left, y: top, width: right - left, height: bottom - top };
	}

	/**
	 * `point` turned `degrees` clockwise around the origin. Page coordinates grow
	 * downwards, so this matches CSS `rotate()`.
	 */
	static rotate(point: IPoint, degrees: number): IPoint {
		const radians = (degrees * Math.PI) / 180;
		const cos = Math.cos(radians);
		const sin = Math.sin(radians);

		return { x: point.x * cos - point.y * sin, y: point.x * sin + point.y * cos };
	}
}
