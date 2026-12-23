/**
 * Stands in for a view transition, because jsdom has no `document.startViewTransition`. The update
 * runs at once, as if the browser had already captured the old page, and the transition ends
 * straight after it unless a test holds it open.
 */
export class ViewTransitionStub implements ViewTransition {
	readonly types = new Set<string>();
	readonly updateCallbackDone: Promise<void>;
	readonly finished: Promise<void>;

	private constructor(
		update: ViewTransitionUpdateCallback | undefined,
		readonly ready: Promise<void>,
		end: () => Promise<void>,
	) {
		this.updateCallbackDone = Promise.resolve(update?.()).then(() => undefined);
		this.finished = this.updateCallbackDone.then(end);
	}

	/**
	 * Gives the test document a `startViewTransition`. Each transition is ready when the promise
	 * `ready` returns settles, and finishes when the one `end` returns settles. Returns the
	 * transitions as they start.
	 */
	static install(
		ready: () => Promise<void> = () => Promise.resolve(),
		end: () => Promise<void> = () => Promise.resolve(),
	): ViewTransitionStub[] {
		const started: ViewTransitionStub[] = [];

		document.startViewTransition = (options) => {
			let update: ViewTransitionUpdateCallback | undefined;

			if (typeof options === 'function') {
				update = options;
			}

			const transition = new ViewTransitionStub(update, ready(), end);

			started.push(transition);

			return transition;
		};

		return started;
	}

	/** Takes `startViewTransition` away again. */
	static uninstall(): void {
		Reflect.deleteProperty(document, 'startViewTransition');
	}

	skipTransition(): void {
		// Nothing to skip: the stub never animates.
	}
}
