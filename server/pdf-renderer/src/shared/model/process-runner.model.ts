import { execFile } from 'node:child_process';
import type { IProcessOptions } from '../interfaces/process-options.interface.ts';
import type { IProcessResult } from '../interfaces/process-result.interface.ts';

/** Runs a program without a shell, so arguments are never interpreted. Tests replace it. */
export class ProcessRunner {
	private static readonly MAX_OUTPUT_BYTES = 16 * 1024 * 1024;

	run(
		command: string,
		args: readonly string[],
		options: IProcessOptions,
	): Promise<IProcessResult> {
		return new Promise((resolve, reject) => {
			execFile(
				command,
				[...args],
				{
					cwd: options.cwd,
					timeout: options.timeoutMs,
					maxBuffer: ProcessRunner.MAX_OUTPUT_BYTES,
					encoding: 'utf8',
				},
				(error, stdout, stderr) => {
					if (error && typeof error.code !== 'number') {
						reject(error);

						return;
					}

					let exitCode = 0;

					if (error && typeof error.code === 'number') {
						exitCode = error.code;
					}

					resolve({ stdout, stderr, exitCode });
				},
			);
		});
	}
}
