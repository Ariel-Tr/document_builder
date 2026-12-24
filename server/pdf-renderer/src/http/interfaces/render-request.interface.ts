/** The body of `POST /render`: an `IPrintSnapshot` from the plugin, or at least its HTML. */
export interface IRenderRequest {
	readonly html: string;
	/** Suggested PDF title and file name. */
	readonly title: string;
}
