import { Box, DocumentPage, IBox } from 'document-builder/core';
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

	/** `rect` moved inside the page, shrunk first if it is larger than the page. */
	clamp(rect: IRect): IRect {
		const width = Math.min(rect.width, this.widthMm);
		const height = Math.min(rect.height, this.heightMm);

		return {
			x: Math.min(Math.max(rect.x, 0), this.widthMm - width),
			y: Math.min(Math.max(rect.y, 0), this.heightMm - height),
			width,
			height,
		};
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
