import type { IProcessResult } from '../../shared/interfaces/process-result.interface.ts';
import { ProcessRunner } from '../../shared/model/process-runner.model.ts';
import type { PopplerTool } from '../types/poppler-tool.type.ts';
import { PopplerRunner } from './poppler-runner.model.ts';

/**
 * Runs poppler in the image from `docker/poppler`, with the work folder mounted at
 * `/work`. The container has no network and is removed when it ends.
 */
export class DockerPopplerRunner extends PopplerRunner {
	readonly label = 'poppler (docker)';
	private readonly docker: string;
	private readonly image: string;

	constructor(docker: string, image: string, processes: ProcessRunner, timeoutMs: number) {
		super(processes, timeoutMs);
		this.docker = docker;
		this.image = image;
	}

	protected exec(
		tool: PopplerTool,
		args: readonly string[],
		workDir: string,
	): Promise<IProcessResult> {
		const dockerArgs = [
			'run',
			'--rm',
			'--network=none',
			'--volume',
			`${workDir}:/work`,
			'--workdir',
			'/work',
			this.image,
			tool,
			...args,
		];

		return this.processes.run(this.docker, dockerArgs, { timeoutMs: this.timeoutMs });
	}
}
