/**
 * Stands in for a Web Animations `Animation`, because jsdom has no `Element.animate`. It never
 * plays: tests check what was asked of it.
 */
export class AnimationStub extends EventTarget implements Animation {
	currentTime: CSSNumberish | null = null;
	effect: AnimationEffect | null = null;
	id = '';
	oncancel: ((this: Animation, event: AnimationPlaybackEvent) => unknown) | null = null;
	onfinish: ((this: Animation, event: AnimationPlaybackEvent) => unknown) | null = null;
	onremove: ((this: Animation, event: Event) => unknown) | null = null;
	readonly overallProgress: number | null = null;
	readonly pending = false;
	playState: AnimationPlayState = 'running';
	playbackRate = 1;
	replaceState: AnimationReplaceState = 'active';
	startTime: CSSNumberish | null = null;
	timeline: AnimationTimeline | null = null;
	readonly finished: Promise<Animation> = Promise.resolve(this);
	readonly ready: Promise<Animation> = Promise.resolve(this);

	cancel(): void {
		this.playState = 'idle';
	}

	commitStyles(): void {
		// Nothing to commit: the stub never changes any styles.
	}

	finish(): void {
		this.playState = 'finished';
	}

	pause(): void {
		this.playState = 'paused';
	}

	persist(): void {
		this.replaceState = 'persisted';
	}

	play(): void {
		this.playState = 'running';
	}

	reverse(): void {
		this.playbackRate = -this.playbackRate;
	}

	updatePlaybackRate(playbackRate: number): void {
		this.playbackRate = playbackRate;
	}
}
