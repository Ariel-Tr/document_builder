import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { IProcessOptions } from '../../shared/interfaces/process-options.interface.ts';
import type { IProcessResult } from '../../shared/interfaces/process-result.interface.ts';
import { ExecutableFinder } from '../../shared/model/executable-finder.model.ts';
import { ProcessRunner } from '../../shared/model/process-runner.model.ts';
import { DockerPopplerRunner } from './docker-poppler-runner.model.ts';
import { LocalPopplerRunner } from './local-poppler-runner.model.ts';
import { PopplerRunnerFactory } from './poppler-runner-factory.model.ts';

/** Records the programs it is asked to run and gives them a fixed exit code. */
class FakeProcesses extends ProcessRunner {
	readonly calls: string[] = [];
	readonly runs: { command: string; args: readonly string[]; options: IProcessOptions }[] = [];

	private readonly exitCode: number;

	constructor(exitCode: number) {
		super();
		this.exitCode = exitCode;
	}

	override async run(
		command: string,
		args: readonly string[],
		options: IProcessOptions,
	): Promise<IProcessResult> {
		this.calls.push([command, ...args].join(' '));
		this.runs.push({ command, args, options });

		return { stdout: 'out', stderr: 'err', exitCode: this.exitCode };
	}
}

describe('PopplerRunnerFactory', () => {
	function finder(files: readonly string[]): ExecutableFinder {
		return new ExecutableFinder('/usr/bin', (file) => files.includes(file));
	}

	it('uses poppler on this machine when both programs are there', async () => {
		const processes = new FakeProcesses(0);
		const runner = await new PopplerRunnerFactory(
			finder(['/usr/bin/pdfinfo', '/usr/bin/pdftoppm', '/usr/bin/docker']),
			processes,
		).detect('poppler-image', 1000);

		assert.ok(runner instanceof LocalPopplerRunner);
		assert.equal(await runner.run('pdfinfo', ['input.pdf'], '/tmp/work'), 'out');
		assert.deepEqual(processes.runs.at(-1), {
			command: '/usr/bin/pdfinfo',
			args: ['input.pdf'],
			options: { cwd: '/tmp/work', timeoutMs: 1000 },
		});
	});

	it('falls back to Docker when the image is there, with the work folder mounted', async () => {
		const processes = new FakeProcesses(0);
		const runner = await new PopplerRunnerFactory(
			finder(['/usr/bin/docker']),
			processes,
		).detect('poppler-image', 1000);

		assert.ok(runner instanceof DockerPopplerRunner);
		await runner.run('pdftoppm', ['-png', 'input.pdf', 'page'], '/tmp/work');
		assert.deepEqual(processes.calls, [
			'/usr/bin/docker image inspect poppler-image',
			'/usr/bin/docker run --rm --network=none --volume /tmp/work:/work --workdir /work poppler-image pdftoppm -png input.pdf page',
		]);
	});

	it('finds nothing without poppler or the Docker image', async () => {
		const factory = (files: readonly string[]): PopplerRunnerFactory =>
			new PopplerRunnerFactory(finder(files), new FakeProcesses(1));

		assert.equal(await factory(['/usr/bin/docker']).detect('poppler-image', 1000), null);
		assert.equal(await factory(['/usr/bin/pdfinfo']).detect('poppler-image', 1000), null);
	});

	it('turns a failed run into an error with what poppler said', async () => {
		const runner = await new PopplerRunnerFactory(
			finder(['/usr/bin/pdfinfo', '/usr/bin/pdftoppm']),
			new FakeProcesses(1),
		).detect('poppler-image', 1000);

		await assert.rejects(
			runner?.run('pdfinfo', ['input.pdf'], '/tmp') ?? Promise.resolve(),
			/pdfinfo could not read the PDF: err/,
		);
	});
});
