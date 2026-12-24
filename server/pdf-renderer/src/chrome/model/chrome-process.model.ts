import { type ChildProcess, spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { IBrowser } from '../interfaces/browser.interface.ts';
import type { IChromeLaunchOptions } from '../interfaces/chrome-launch-options.interface.ts';
import { CHROME_ARGUMENTS } from '../data/chrome-arguments.data.ts';
import { DevToolsConnection } from './dev-tools-connection.model.ts';
import { DevToolsError } from './dev-tools-error.model.ts';

/**
 * One headless Chrome with its own throwaway profile, and the DevTools connection to it.
 * Chrome picks a free debugging port and writes it to `DevToolsActivePort`.
 */
export class ChromeProcess implements IBrowser {
	private static readonly POLL_MS = 50;

	readonly connection: DevToolsConnection;
	private readonly child: ChildProcess;
	private readonly profileDir: string;

	private constructor(child: ChildProcess, profileDir: string, connection: DevToolsConnection) {
		this.child = child;
		this.profileDir = profileDir;
		this.connection = connection;
	}

	static async launch(executable: string, options: IChromeLaunchOptions): Promise<ChromeProcess> {
		const profileDir = mkdtempSync(join(tmpdir(), 'document-builder-chrome-'));
		const args = [...CHROME_ARGUMENTS, `--user-data-dir=${profileDir}`];

		if (options.noSandbox) {
			args.push('--no-sandbox');
		}

		args.push('about:blank');

		const child = spawn(executable, args, { stdio: 'ignore' });

		try {
			const url = await ChromeProcess.debuggerUrl(child, profileDir, options.timeoutMs);
			const connection = await DevToolsConnection.open(url, options.timeoutMs);

			return new ChromeProcess(child, profileDir, connection);
		} catch (error) {
			child.kill();
			ChromeProcess.removeProfile(profileDir);
			throw error;
		}
	}

	/** Whether Chrome is still there to print. */
	get running(): boolean {
		return this.child.exitCode === null && !this.connection.closed;
	}

	close(): void {
		this.connection.close();
		this.child.kill();
		ChromeProcess.removeProfile(this.profileDir);
	}

	/** Waits for Chrome to write its port and browser path to `DevToolsActivePort`. */
	private static async debuggerUrl(
		child: ChildProcess,
		profileDir: string,
		timeoutMs: number,
	): Promise<string> {
		const file = join(profileDir, 'DevToolsActivePort');
		const deadline = Date.now() + timeoutMs;

		while (Date.now() < deadline) {
			if (child.exitCode !== null) {
				throw new DevToolsError(
					`Chrome stopped while starting (exit code ${child.exitCode}).`,
				);
			}

			if (existsSync(file)) {
				const [port, path] = readFileSync(file, 'utf8').split('\n');

				if (port && path) {
					return `ws://127.0.0.1:${port.trim()}${path.trim()}`;
				}
			}

			await new Promise((resolve) => setTimeout(resolve, ChromeProcess.POLL_MS));
		}

		throw new DevToolsError('Chrome did not start in time.');
	}

	private static removeProfile(profileDir: string): void {
		rmSync(profileDir, { recursive: true, force: true, maxRetries: 3 });
	}
}
