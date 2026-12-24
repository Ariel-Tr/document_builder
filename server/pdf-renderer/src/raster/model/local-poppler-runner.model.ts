import type { IProcessResult } from '../../shared/interfaces/process-result.interface.ts';
import { ProcessRunner } from '../../shared/model/process-runner.model.ts';
import type { PopplerTool } from '../types/poppler-tool.type.ts';
import { PopplerRunner } from './poppler-runner.model.ts';

/** Runs poppler installed on this machine (`brew install poppler`, `apt install poppler-utils`). */
export class LocalPopplerRunner extends PopplerRunner {
	readonly label = 'poppler (local)';
	private readonly tools: Readonly<Record<PopplerTool, string>>;

	constructor(
		tools: Readonly<Record<PopplerTool, string>>,
		processes: ProcessRunner,
		timeoutMs: number,
	) {
		super(processes, timeoutMs);
		this.tools = tools;
	}

	protected exec(
		tool: PopplerTool,
		args: readonly string[],
		workDir: string,
	): Promise<IProcessResult> {
		return this.processes.run(this.tools[tool], args, {
			cwd: workDir,
			timeoutMs: this.timeoutMs,
		});
	}
}
