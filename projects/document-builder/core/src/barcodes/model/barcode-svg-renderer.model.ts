import { HEX_COLOR_PATTERN } from '../../shared/data/hex-color-pattern.data';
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
		const width = matrix.width + quietZone * 2;
		let height = 1;
		let offsetY = 0;
		let aspect = 'none';

		if (dimension === 'matrix') {
			height = matrix.height + quietZone * 2;
			offsetY = quietZone;
			aspect = 'xMidYMid meet';
		}

		const color = BarcodeSvgRenderer.safeColor(options.color) ?? '#000000';
		const background = BarcodeSvgRenderer.backgroundRect(options.background, width, height);
		const path = BarcodeSvgRenderer.path(matrix, quietZone, offsetY);

		return (
			`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" ` +
			`preserveAspectRatio="${aspect}" shape-rendering="crispEdges">` +
			`${background}<path fill="${color}" d="${path}"/></svg>`
		);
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

	private static backgroundRect(color: string | null, width: number, height: number): string {
		const safe = BarcodeSvgRenderer.safeColor(color);

		if (!safe) {
			return '';
		}

		return `<rect width="${width}" height="${height}" fill="${safe}"/>`;
	}

	/** Only hex colours reach the markup, so a stored value can't inject SVG. */
	private static safeColor(color: string | null): string | null {
		if (color && HEX_COLOR_PATTERN.test(color)) {
			return color;
		}

		return null;
	}
}
