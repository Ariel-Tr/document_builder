/** The designer's fixed settings, agreed in DESIGN.md §8. Lengths are in millimetres. */
export const DESIGNER_DEFAULTS = {
	/** Grid spacing when snapping is on. */
	gridMm: 5,
	/** Alignment guides snap within this many screen pixels. */
	guideThresholdPx: 4,
	/** Arrow keys move or resize by this much; with Shift, by `largeStepMm`. */
	stepMm: 1,
	largeStepMm: 5,
	/** Shift while rotating snaps to this many degrees. */
	rotationStep: 15,
	/** Smallest width or height a pointer resize allows. */
	minSizeMm: 2,
	/** A pointer has to move this many screen pixels before a click becomes a drag. */
	dragThresholdPx: 3,
	/** How far a duplicate lands from the original. */
	duplicateOffsetMm: 5,
	/** Clicked palette items stack inside this margin, from the left and top edges. */
	pageMarginMm: 15,
	/** Space between a clicked palette item and the element above it. */
	stackGapMm: 3,
	/** Zoom steps for zoom in and out, in percent. */
	zoomLevels: [50, 75, 100, 125, 150, 175, 200],
	/** CSS pixels per millimetre at 100% zoom. */
	pxPerMm: 96 / 25.4,
	/** Width of a page imported from an image that isn't A4 or Letter shaped. */
	importPageWidthMm: 210,
	/** How close an imported image's proportions must be to A4 or Letter to use that format. */
	importSizeTolerance: 0.02,
	/** Resolution for PDF pages imported through the host's rasterizer. */
	importDpi: 150,
	/** Most pages one PDF import renders when no page limit applies. */
	importMaxPages: 50,
} as const;
