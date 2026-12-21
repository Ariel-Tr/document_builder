/** Upload settings used when the host doesn't set them (DESIGN.md §5). */
export const UPLOAD_DEFAULTS = {
	maxSizeMb: 10,
	/** Bytes read from the start of a file to recognise its format. */
	headerBytes: 16,
} as const;
