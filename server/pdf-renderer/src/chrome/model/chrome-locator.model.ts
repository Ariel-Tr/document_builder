import { ExecutableFinder } from '../../shared/model/executable-finder.model.ts';
import { CHROME_CANDIDATES } from '../data/chrome-candidates.data.ts';

/** Finds the installed Chrome or Chromium: the configured path, then the usual places. */
export class ChromeLocator {
	private readonly finder: ExecutableFinder;
	private readonly platform: string;

	constructor(
		finder: ExecutableFinder = new ExecutableFinder(),
		platform: string = process.platform,
	) {
		this.finder = finder;
		this.platform = platform;
	}

	locate(configured: string | null): string | null {
		const candidates: string[] = [];

		if (configured !== null) {
			candidates.push(configured);
		}

		candidates.push(...(CHROME_CANDIDATES[this.platform] ?? []));

		return this.finder.find(candidates);
	}
}
