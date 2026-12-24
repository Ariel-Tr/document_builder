/** How to start Chrome. */
export interface IChromeLaunchOptions {
	/** Turn off Chrome's sandbox, which containers running as root need. */
	readonly noSandbox: boolean;
	/** How long Chrome may take to start, and a page to print. */
	readonly timeoutMs: number;
}
