/** An arrow-key step on a movable element, in millimetres: a move, or a resize with Alt. */
export interface INudge {
	readonly dxMm: number;
	readonly dyMm: number;
	readonly resize: boolean;
}
