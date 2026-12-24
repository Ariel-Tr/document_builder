import { OrientationLock } from './orientation-lock.model';

describe('OrientationLock', () => {
	let fullscreen: Element | null;
	let lock: ReturnType<typeof vi.fn>;
	let unlock: ReturnType<typeof vi.fn>;
	let requestFullscreen: ReturnType<typeof vi.fn>;
	let exitFullscreen: ReturnType<typeof vi.fn>;

	function install(orientation: object | undefined): void {
		Object.defineProperty(screen, 'orientation', { value: orientation, configurable: true });
	}

	beforeEach(() => {
		fullscreen = null;
		lock = vi.fn(async () => undefined);
		unlock = vi.fn();
		requestFullscreen = vi.fn(async () => {
			fullscreen = document.documentElement;
		});
		exitFullscreen = vi.fn(async () => {
			fullscreen = null;
		});
		Object.defineProperty(document, 'fullscreenElement', {
			get: () => fullscreen,
			configurable: true,
		});
		Object.defineProperty(document.documentElement, 'requestFullscreen', {
			value: requestFullscreen,
			configurable: true,
		});
		Object.defineProperty(document, 'exitFullscreen', {
			value: exitFullscreen,
			configurable: true,
		});
		install({ type: 'portrait-primary', lock, unlock });
	});

	afterEach(() => {
		install(undefined);
	});

	it('enters full screen, locks to landscape and lets go again', async () => {
		const orientation = new OrientationLock(document);

		expect(await orientation.landscape()).toBe(true);
		expect(requestFullscreen).toHaveBeenCalled();
		expect(lock).toHaveBeenCalledWith('landscape');

		await orientation.release();

		expect(unlock).toHaveBeenCalled();
		expect(exitFullscreen).toHaveBeenCalled();
	});

	it('leaves full screen it did not enter alone', async () => {
		fullscreen = document.body;
		const orientation = new OrientationLock(document);

		await orientation.landscape();
		await orientation.release();

		expect(requestFullscreen).not.toHaveBeenCalled();
		expect(exitFullscreen).not.toHaveBeenCalled();
	});

	it("reports false where the browser can't lock, and undoes full screen", async () => {
		lock.mockRejectedValue(new Error('Not supported'));
		const orientation = new OrientationLock(document);

		expect(await orientation.landscape()).toBe(false);
		expect(exitFullscreen).toHaveBeenCalled();
	});

	it('reports false without screen orientation locking', async () => {
		install({ type: 'portrait-primary' });

		expect(await new OrientationLock(document).landscape()).toBe(false);
		expect(requestFullscreen).not.toHaveBeenCalled();
	});
});
