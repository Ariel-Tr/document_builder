import { accessSync, constants } from 'node:fs';
import { delimiter, join } from 'node:path';

/** Finds programs on the PATH or at known places. Tests give it their own file check. */
export class ExecutableFinder {
	private readonly path: string;
	private readonly isExecutable: (file: string) => boolean;

	constructor(
		path: string = process.env['PATH'] ?? '',
		isExecutable: (file: string) => boolean = ExecutableFinder.canExecute,
	) {
		this.path = path;
		this.isExecutable = isExecutable;
	}

	/** The first of `candidates` that exists: absolute paths as they are, names on the PATH. */
	find(candidates: readonly string[]): string | null {
		for (const candidate of candidates) {
			const found = this.resolve(candidate);

			if (found !== null) {
				return found;
			}
		}

		return null;
	}

	private resolve(candidate: string): string | null {
		if (candidate.includes('/') || candidate.includes('\\')) {
			if (this.isExecutable(candidate)) {
				return candidate;
			}

			return null;
		}

		for (const directory of this.path.split(delimiter)) {
			if (directory === '') {
				continue;
			}

			const file = join(directory, candidate);

			if (this.isExecutable(file)) {
				return file;
			}
		}

		return null;
	}

	private static canExecute(file: string): boolean {
		try {
			accessSync(file, constants.X_OK);

			return true;
		} catch {
			return false;
		}
	}
}
