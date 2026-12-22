import { AnimationStub } from '../../../testing/model/animation-stub.model';
import { MediaQueryStub } from '../../../testing/model/media-query-stub.model';
import { ViewTransitionStub } from '../../../testing/model/view-transition-stub.model';
import { ThemeReveal } from './theme-reveal.model';

describe('ThemeReveal', () => {
	let media: (query: string) => MediaQueryStub;
	let origin: HTMLButtonElement;
	let animation: AnimationStub;
	let animate: ReturnType<typeof vi.fn<Element['animate']>>;

	beforeEach(() => {
		media = MediaQueryStub.install();
		animation = new AnimationStub();
		animate = vi.fn<Element['animate']>(() => animation);
		document.documentElement.animate = animate;
		origin = document.createElement('button');
		// The toggle's centre is at (120, 30).
		vi.spyOn(origin, 'getBoundingClientRect').mockReturnValue(new DOMRect(100, 10, 40, 40));
	});

	afterEach(() => {
		ViewTransitionStub.uninstall();
		Reflect.deleteProperty(document.documentElement, 'animate');
	});

	/** Runs the reveal and notes the `data-theme-reveal` value the update saw. */
	async function run(mode: 'light' | 'dark'): Promise<{ updates: (string | undefined)[] }> {
		const updates: (string | undefined)[] = [];

		await new ThemeReveal(document).run(origin, mode, () => {
			updates.push(document.documentElement.dataset['themeReveal']);
		});

		return { updates };
	}

	/** The distance from the toggle's centre to the furthest corner of the window. */
	function radius(): number {
		const width = document.defaultView?.innerWidth ?? 0;
		const height = document.defaultView?.innerHeight ?? 0;

		return Math.hypot(Math.max(120, width - 120), Math.max(30, height - 30));
	}

	it('switches at once when the browser has no view transitions', async () => {
		const { updates } = await run('light');

		expect(updates).toEqual([undefined]);
		expect(animate).not.toHaveBeenCalled();
	});

	it('switches at once when the user prefers less motion', async () => {
		const started = ViewTransitionStub.install();
		media('(prefers-reduced-motion: reduce)').set(true);

		const { updates } = await run('light');

		expect(updates).toEqual([undefined]);
		expect(started).toEqual([]);
		expect(animate).not.toHaveBeenCalled();
	});

	it('grows the light page in a circle from the centre of the toggle', async () => {
		const started = ViewTransitionStub.install();

		const { updates } = await run('light');

		expect(started).toHaveLength(1);
		expect(updates).toEqual(['grow']);
		expect(animate).toHaveBeenCalledWith(
			{
				clipPath: ['circle(0px at 120px 30px)', `circle(${radius()}px at 120px 30px)`],
				opacity: [0.5, 1],
			},
			{
				duration: ThemeReveal.DURATION_MS,
				easing: 'ease-in',
				direction: 'normal',
				fill: 'forwards',
				pseudoElement: '::view-transition-new(root)',
			},
		);
	});

	it('shrinks the light page back into the toggle when switching to dark', async () => {
		ViewTransitionStub.install();

		const { updates } = await run('dark');

		expect(updates).toEqual(['shrink']);
		expect(animate).toHaveBeenCalledWith(
			expect.objectContaining({
				clipPath: ['circle(0px at 120px 30px)', `circle(${radius()}px at 120px 30px)`],
			}),
			expect.objectContaining({
				direction: 'reverse',
				pseudoElement: '::view-transition-old(root)',
			}),
		);
	});

	// Without the held frame, the old light page flashed for a frame after shrinking to dark.
	it('holds the last frame until the transition ends, then lets it go', async () => {
		let end: () => void = () => undefined;
		ViewTransitionStub.install(
			undefined,
			() =>
				new Promise<void>((resolve) => {
					end = () => resolve();
				}),
		);
		const cancel = vi.spyOn(animation, 'cancel');

		const running = run('dark');

		await vi.waitFor(() => expect(animate).toHaveBeenCalled());
		expect(animate).toHaveBeenCalledWith(
			expect.anything(),
			expect.objectContaining({ fill: 'forwards' }),
		);
		expect(cancel).not.toHaveBeenCalled();

		end();
		await running;

		expect(cancel).toHaveBeenCalledOnce();
	});

	it('clears its page marker when the animation ends', async () => {
		ViewTransitionStub.install();

		await run('light');

		expect(document.documentElement.dataset['themeReveal']).toBeUndefined();
	});

	it('still switches when the browser skips the animation', async () => {
		ViewTransitionStub.install(() => Promise.reject(new DOMException('Skipped', 'AbortError')));

		const { updates } = await run('dark');

		expect(updates).toEqual(['shrink']);
		expect(animate).not.toHaveBeenCalled();
		expect(document.documentElement.dataset['themeReveal']).toBeUndefined();
	});

	it('lets other errors through', async () => {
		ViewTransitionStub.install(() => Promise.reject(new Error('Broken update')));

		await expect(run('light')).rejects.toThrow('Broken update');
		expect(document.documentElement.dataset['themeReveal']).toBeUndefined();
	});
});
