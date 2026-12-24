/** What a signature drawing needs from a 2D canvas context. */
export type SignatureCanvas = Pick<
	CanvasRenderingContext2D,
	| 'arc'
	| 'beginPath'
	| 'clearRect'
	| 'fill'
	| 'fillStyle'
	| 'lineCap'
	| 'lineJoin'
	| 'lineTo'
	| 'lineWidth'
	| 'moveTo'
	| 'quadraticCurveTo'
	| 'stroke'
	| 'strokeStyle'
>;
