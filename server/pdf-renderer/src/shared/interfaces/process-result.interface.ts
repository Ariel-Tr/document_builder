/** What a finished program printed and how it ended. */
export interface IProcessResult {
	readonly stdout: string;
	readonly stderr: string;
	readonly exitCode: number;
}
