/** How the reveal animates the switch to one mode. */
export interface IThemeRevealStep {
	/** Set as `data-theme-reveal` on the page root while the reveal runs. */
	readonly name: 'grow' | 'shrink';
	/** The page snapshot that is clipped to the circle. */
	readonly pseudoElement: string;
	/** `reverse` plays the growing circle backwards, so it shrinks. */
	readonly direction: PlaybackDirection;
}
