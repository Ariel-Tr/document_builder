/** The filler's fixed settings, agreed in DESIGN.md §9 and §10. Lengths are in millimetres. */
export const FILLER_DEFAULTS = {
	/** Below this width the filler uses bottom sheets and a full-screen signing pad. */
	compactBelowPx: 640,
	/** A draft saves this long after the last change. */
	autosaveDelayMs: 1000,
	/** Arrow keys move or resize a movable element by this much; with Shift, by `largeStepMm`. */
	stepMm: 1,
	largeStepMm: 5,
	/** Smallest width or height a resize allows. */
	minSizeMm: 2,
	/** A pointer has to move this many screen pixels before a press becomes a drag. */
	dragThresholdPx: 3,
	/** Edges this many screen pixels apart snap together while an element moves. */
	guideThresholdPx: 4,
	/** Zoom steps for the zoom buttons; pinch zoom stays between the first and the last. */
	zoomLevels: [50, 75, 100, 125, 150, 175, 200],
	/** Space around the pages, in CSS pixels. */
	paddingPx: 24,
	/** Signature images have this many pixels per millimetre of the element (about 300 dpi). */
	signaturePxPerMm: 12,
} as const;
