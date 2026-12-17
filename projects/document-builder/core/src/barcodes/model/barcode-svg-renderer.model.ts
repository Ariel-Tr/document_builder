import { HEX_COLOR_PATTERN } from '../../shared/data/hex-color-pattern.data';
import { IBarcodeDrawing } from '../interfaces/barcode-drawing.interface';
import { IBarcodeSvgOptions } from '../interfaces/barcode-svg-options.interface';
import { BarcodeDimension } from '../types/barcode-dimension.type';
import { BarcodeMatrix } from './barcode-matrix.model';

/**
 * Draws a barcode matrix as SVG, with its quiet zone. Matrix codes keep square
 * modules; linear codes stretch to fill the element's box.
 */
export class BarcodeSvgRenderer {
	render(
		matrix: BarcodeMatrix,
		dimension: BarcodeDimension,
		quietZone: number,
		options: IBarcodeSvgOptions,
	): string {
		const drawing = this.drawing(matrix, dimension, quietZone, options);
		let background = '';

		if (drawing.background) {
			background =
				`<rect width="${drawing.width}" height="${drawing.height}" ` +
				`fill="${drawing.background}"/>`;
		}

		return (
			`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${drawing.width} ${drawing.height}" ` +
			`preserveAspectRatio="${drawing.preserveAspectRatio}" shape-rendering="crispEdges">` +
			`${background}<path fill="${drawing.color}" d="${drawing.path}"/></svg>`
		);
	}

	/** The parts of the SVG, for views that build the markup themselves. */
	drawing(
		matrix: BarcodeMatrix,
		dimension: BarcodeDimension,
		quietZone: number,
		options: IBarcodeSvgOptions,
	): IBarcodeDrawing {
		const width = matrix.width + quietZone * 2;
		let height = 1;
		let offsetY = 0;
		let preserveAspectRatio = 'none';

		if (dimension === 'matrix') {
			height = matrix.height + quietZone * 2;
			offsetY = quietZone;
			preserveAspectRatio = 'xMidYMid meet';
		}

		return {
			width,
			height,
			preserveAspectRatio,
			path: BarcodeSvgRenderer.path(matrix, quietZone, offsetY),
			color: BarcodeSvgRenderer.safeColor(options.color) ?? '#000000',
			background: BarcodeSvgRenderer.safeColor(options.background),
		};
	}

	/** One closed rectangle per horizontal run of dark modules. */
	private static path(matrix: BarcodeMatrix, offsetX: number, offsetY: number): string {
		const parts: string[] = [];

		for (let y = 0; y < matrix.height; y++) {
			let x = 0;

			while (x < matrix.width) {
				if (!matrix.isDark(x, y)) {
					x += 1;
					continue;
				}

				const start = x;

				while (x < matrix.width && matrix.isDark(x, y)) {
					x += 1;
				}

				const length = x - start;
				parts.push(`M${start + offsetX} ${y + offsetY}h${length}v1h-${length}z`);
			}
		}

		return parts.join('');
	}

	/** Only hex colours reach the markup, so a stored value can't inject SVG. */
	private static safeColor(color: string | null): string | null {
		if (color && HEX_COLOR_PATTERN.test(color)) {
			return color;
		}

		return null;
	}
}
