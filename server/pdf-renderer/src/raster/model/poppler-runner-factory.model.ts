import { ExecutableFinder } from '../../shared/model/executable-finder.model.ts';
import { ProcessRunner } from '../../shared/model/process-runner.model.ts';
import { DockerPopplerRunner } from './docker-poppler-runner.model.ts';
import { LocalPopplerRunner } from './local-poppler-runner.model.ts';
import type { PopplerRunner } from './poppler-runner.model.ts';

/** Picks where poppler runs: installed on this machine, else in Docker, else nowhere. */
export class PopplerRunnerFactory {
	private static readonly CHECK_TIMEOUT_MS = 10000;

	private readonly finder: ExecutableFinder;
	private readonly processes: ProcessRunner;

	constructor(finder: ExecutableFinder, processes: ProcessRunner) {
		this.finder = finder;
		this.processes = processes;
	}

	/** `null` when neither poppler nor the Docker image is there. */
	async detect(image: string, timeoutMs: number): Promise<PopplerRunner | null> {
		const pdfinfo = this.finder.find(['pdfinfo']);
		const pdftoppm = this.finder.find(['pdftoppm']);

		if (pdfinfo !== null && pdftoppm !== null) {
			return new LocalPopplerRunner({ pdfinfo, pdftoppm }, this.processes, timeoutMs);
		}

		const docker = this.finder.find(['docker']);

		if (docker !== null && (await this.hasImage(docker, image))) {
			return new DockerPopplerRunner(docker, image, this.processes, timeoutMs);
		}

		return null;
	}

	private async hasImage(docker: string, image: string): Promise<boolean> {
		try {
			const result = await this.processes.run(docker, ['image', 'inspect', image], {
				timeoutMs: PopplerRunnerFactory.CHECK_TIMEOUT_MS,
			});

			return result.exitCode === 0;
		} catch {
			return false;
		}
	}
}
