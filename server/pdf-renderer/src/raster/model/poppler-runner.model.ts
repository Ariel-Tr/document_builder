import type { IProcessResult } from '../../shared/interfaces/process-result.interface.ts';
import { ProcessRunner } from '../../shared/model/process-runner.model.ts';
import type { PopplerTool } from '../types/poppler-tool.type.ts';
import { RasterizeError } from './rasterize-error.model.ts';

/**
 * Runs a poppler program on files in a work folder. Arguments name files relative to
 * that folder, so the same call works on this machine and inside a container.
 */
export abstract class PopplerRunner {
	protected readonly processes: ProcessRunner;
	protected readonly timeoutMs: number;

	constructor(processes: ProcessRunner, timeoutMs: number) {
		this.processes = processes;
		this.timeoutMs = timeoutMs;
	}

	/** Where poppler runs, for the health check. */
	abstract readonly label: string;

	/** Runs `tool` in `workDir`; a non-zero exit becomes a `RasterizeError`. */
	async run(tool: PopplerTool, args: readonly string[], workDir: string): Promise<string> {
		const result = await this.exec(tool, args, workDir);

		if (result.exitCode !== 0) {
			throw new RasterizeError(`${tool} could not read the PDF: ${result.stderr.trim()}`);
		}

		return result.stdout;
	}

	protected abstract exec(
		tool: PopplerTool,
		args: readonly string[],
		workDir: string,
	): Promise<IProcessResult>;
}
