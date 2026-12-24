/** How to run a program. */
export interface IProcessOptions {
	/** Working directory; the server's own when left out. */
	readonly cwd?: string;
	/** Stop the program after this long. */
	readonly timeoutMs: number;
}
