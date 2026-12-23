import { THEME_REVEAL_STEPS } from '../data/theme-reveal-steps.data';
import { ColorMode } from '../types/color-mode.type';

/**
 * Switches the colour mode inside a view transition, the way the demo's theme toggle shows it: a
 * circle centred on the toggle grows or shrinks between the old and the new page. Without view
 * transitions, or when the user prefers less motion, the mode simply changes.
 *
 * The page styles that go with it are in `src/styles.scss`.
 */
export class ThemeReveal {
	/** How long the circle takes to cover the page, in milliseconds. */
	static readonly DURATION_MS = 400;

	constructor(private readonly document: Document) {}

	/**
	 * Runs `update`, which must put the page in `mode` before it returns, and animates the change
	 * from the centre of `origin`. Resolves when the animation has ended.
	 */
	async run(origin: Element, mode: ColorMode, update: () => void): Promise<void> {
		const view = this.document.defaultView;

		if (!view || !this.canAnimate(view)) {
			update();

			return;
		}

		const root = this.document.documentElement;
		const step = THEME_REVEAL_STEPS[mode];
		const box = origin.getBoundingClientRect();
		const x = box.left + box.width / 2;
		const y = box.top + box.height / 2;
		// Far enough to reach the corner of the window furthest from the toggle.
		const radius = Math.hypot(
			Math.max(x, view.innerWidth - x),
			Math.max(y, view.innerHeight - y),
		);

		root.dataset['themeReveal'] = step.name;
		const transition = this.document.startViewTransition(update);

		try {
			await transition.ready;
			const animation = root.animate(
				{
					clipPath: [
						`circle(0px at ${x}px ${y}px)`,
						`circle(${radius}px at ${x}px ${y}px)`,
					],
					// The circle starts half see-through and brightens as it grows.
					opacity: [0.5, 1],
				},
				{
					duration: ThemeReveal.DURATION_MS,
					easing: 'ease-in',
					direction: step.direction,
					// Hold the last frame until the transition ends. Without it the clip comes off a
					// frame early, and when shrinking, the whole old (light) page flashes on top.
					fill: 'forwards',
					pseudoElement: step.pseudoElement,
				},
			);
			await transition.finished;
			// Let the held frame go. Left in place, it would land on the next transition's snapshot.
			animation.cancel();
		} catch (error) {
			// The browser skipped the animation, for example in a hidden tab. The mode still changed.
			if (!(error instanceof DOMException)) {
				throw error;
			}
		} finally {
			delete root.dataset['themeReveal'];
		}
	}

	private canAnimate(view: Window): boolean {
		if (typeof this.document.startViewTransition !== 'function') {
			return false;
		}

		return !view.matchMedia('(prefers-reduced-motion: reduce)').matches;
	}
}
