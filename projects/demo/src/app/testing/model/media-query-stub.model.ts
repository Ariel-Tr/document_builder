/**
 * Stands in for a `MediaQueryList`, because jsdom has no `matchMedia`. `install()` gives the
 * test document's window a `matchMedia` that returns one stub per query, unmatched until `set()`.
 */
export class MediaQueryStub extends EventTarget implements MediaQueryList {
	onchange: MediaQueryList['onchange'] = null;
	matches = false;

	private constructor(readonly media: string) {
		super();
	}

	/** Installs the stubs and returns the lookup `matchMedia` now uses. */
	static install(): (query: string) => MediaQueryStub {
		const view = document.defaultView;

		if (!view) {
			throw new Error('Expected the test document to have a window.');
		}

		const stubs = new Map<string, MediaQueryStub>();
		const lookup = (query: string): MediaQueryStub => {
			let stub = stubs.get(query);

			if (!stub) {
				stub = new MediaQueryStub(query);
				stubs.set(query, stub);
			}

			return stub;
		};

		view.matchMedia = lookup;

		return lookup;
	}

	/** Changes whether the query matches and tells its `change` listeners. */
	set(matches: boolean): void {
		this.matches = matches;
		this.dispatchEvent(new Event('change'));
	}

	/** The deprecated listener API, which the demo doesn't use. */
	addListener(): void {
		throw new Error('Use addEventListener.');
	}

	removeListener(): void {
		throw new Error('Use removeEventListener.');
	}
}
