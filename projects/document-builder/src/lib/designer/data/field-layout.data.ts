/** Spacing for Generate from data, in millimetres. */
export const FIELD_LAYOUT = {
	margin: 15,
	/** Space between the lowest existing element and the first generated row. */
	startGap: 6,
	rowGap: 3,
	rowHeight: 8,
	/** Rows for image fields are taller. */
	imageRowHeight: 30,
	columnGap: 4,
	/** Share of the usable width the label column takes. */
	labelShare: 0.35,
} as const;
