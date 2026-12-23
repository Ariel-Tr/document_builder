/** Limits for files uploaded in the plugin: designer images and imported pages. */
export interface IUploadConfig {
	/**
	 * Largest file, in megabytes. Defaults to 10. An image the filler uploads can have a
	 * lower limit of its own, never a higher one.
	 */
	readonly maxSizeMb?: number;
}
