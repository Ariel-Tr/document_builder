import { IFieldDefinition } from 'document-builder/core';
import { FIELD_LAYOUT } from '../data/field-layout.data';
import { IFieldPlacement } from '../interfaces/field-placement.interface';
import { PageGeometry } from '../../shared/model/page-geometry.model';

/**
 * Lays out Generate from data: one row per field, a label on the left and the value on
 * the right, starting below the lowest element and continuing on new pages of the same
 * size when a page is full.
 */
export class FieldLayoutPlanner {
	constructor(private readonly geometry: PageGeometry) {}

	/** `lowestBottom` is the bottom of the lowest element on the last page, or `null` if it's empty. */
	plan(fields: readonly IFieldDefinition[], lowestBottom: number | null): IFieldPlacement[] {
		const { margin, rowGap, rowHeight, columnGap, labelShare } = FIELD_LAYOUT;
		const usable = this.geometry.widthMm - margin * 2;
		const labelWidth = FieldLayoutPlanner.round(usable * labelShare);
		const valueX = FieldLayoutPlanner.round(margin + labelWidth + columnGap);
		const valueWidth = FieldLayoutPlanner.round(this.geometry.widthMm - margin - valueX);
		const bottomLimit = this.geometry.heightMm - margin;
		const placements: IFieldPlacement[] = [];
		let page = 0;
		let y: number = margin;

		if (lowestBottom !== null) {
			y = Math.max(margin, lowestBottom + FIELD_LAYOUT.startGap);
		}

		for (const field of fields) {
			const height = FieldLayoutPlanner.rowHeightFor(field);

			// A row that doesn't fit starts a new page, unless the page has nothing on it yet.
			if (y + height > bottomLimit && y > margin) {
				page += 1;
				y = margin;
			}

			placements.push({
				field,
				page,
				label: { x: margin, y, width: labelWidth, height: rowHeight },
				value: { x: valueX, y, width: valueWidth, height },
			});
			y += height + rowGap;
		}

		return placements;
	}

	private static round(value: number): number {
		return Math.round(value * 100) / 100;
	}

	private static rowHeightFor(field: IFieldDefinition): number {
		if (field.type === 'imageUrl') {
			return FIELD_LAYOUT.imageRowHeight;
		}

		return FIELD_LAYOUT.rowHeight;
	}
}
