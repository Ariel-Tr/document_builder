/** Mask penalty weights from ISO/IEC 18004 section 7.8.3. */
export const QR_PENALTY_WEIGHTS = {
	run: 3,
	block: 3,
	finderLike: 40,
	balance: 10,
} as const;
