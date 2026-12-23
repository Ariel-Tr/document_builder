/**
 * `matchMedia` for tests, which jsdom lacks. Queries match as `install()` and `set()`
 * say, and `set()` tells the listeners, as a resized window or a turned phone would.
 */
export class MediaQueryStub {
	private readonly listeners = new Map<string, Set<unknown>>();

	private constructor(private readonly results: Record<string, boolean>) {}

	/** Replaces `window.matchMedia`; queries not in `results` don't match. */
	static install(results: Readonly<Record<string, boolean>> = {}): MediaQueryStub {
		const stub = new MediaQueryStub({ ...results });

		Object.defineProperty(window, 'matchMedia', {
			value: (query: string) => stub.list(query),
			configurable: true,
			writable: true,
		});

		return stub;
	}

	static uninstall(): void {
		Reflect.deleteProperty(window, 'matchMedia');
	}

	set(query: string, matches: boolean): void {
		this.results[query] = matches;

		for (const listener of this.listeners.get(query) ?? []) {
			if (typeof listener === 'function') {
				listener();
			}
		}
	}

	/** How many listeners `query` has, to check they are removed again. */
	listenerCount(query: string): number {
		return this.listeners.get(query)?.size ?? 0;
	}

	private list(
		query: string,
	): Pick<MediaQueryList, 'media' | 'matches' | 'addEventListener' | 'removeEventListener'> {
		const results = this.results;
		const listeners = this.listeners.get(query) ?? new Set<unknown>();

		this.listeners.set(query, listeners);

		return {
			media: query,
			get matches(): boolean {
				return results[query] ?? false;
			},
			addEventListener: (_type: string, listener: unknown): void => {
				listeners.add(listener);
			},
			removeEventListener: (_type: string, listener: unknown): void => {
				listeners.delete(listener);
			},
		};
	}
}
