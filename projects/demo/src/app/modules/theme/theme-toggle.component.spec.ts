import { TestBed } from '@angular/core/testing';
import { provideDocumentBuilder, ThemeMode, ThemeService } from 'document-builder';
import { MediaQueryStub } from '../../testing/model/media-query-stub.model';
import { ViewTransitionStub } from '../../testing/model/view-transition-stub.model';
import { ThemeToggleComponent } from './theme-toggle.component';

describe('ThemeToggleComponent', () => {
	let media: (query: string) => MediaQueryStub;

	beforeEach(() => {
		media = MediaQueryStub.install();
	});

	afterEach(() => {
		ViewTransitionStub.uninstall();
	});

	async function render(theme: ThemeMode = 'system') {
		TestBed.configureTestingModule({ providers: [provideDocumentBuilder({ theme })] });

		const fixture = TestBed.createComponent(ThemeToggleComponent);
		await fixture.whenStable();
		const button = (fixture.nativeElement as HTMLElement).querySelector('button');

		if (!button) {
			throw new Error('Expected the toggle button.');
		}

		return { fixture, button, theme: TestBed.inject(ThemeService) };
	}

	function osDark(): MediaQueryStub {
		return media('(prefers-color-scheme: dark)');
	}

	it('starts in the OS mode and offers the other one', async () => {
		osDark().set(true);
		const { button } = await render();

		expect(button.getAttribute('aria-label')).toBe('Switch to light mode');
		expect(button.title).toBe('Switch to light mode');
		expect(button.classList).toContain('dark');
	});

	it('shows the moon when the OS is light', async () => {
		const { button } = await render();

		expect(button.getAttribute('aria-label')).toBe('Switch to dark mode');
		expect(button.classList).not.toContain('dark');
		expect(button.querySelector('.sun')).not.toBeNull();
		expect(button.querySelector('.moon')).not.toBeNull();
	});

	it('forces the other mode on click, and switches back on the next', async () => {
		osDark().set(true);
		const { fixture, button, theme } = await render();

		button.click();
		await fixture.whenStable();

		expect(theme.mode()).toBe('light');
		expect(button.getAttribute('aria-label')).toBe('Switch to dark mode');

		button.click();
		await fixture.whenStable();

		expect(theme.mode()).toBe('dark');
		expect(button.getAttribute('aria-label')).toBe('Switch to light mode');
	});

	it('follows the OS until a mode is forced', async () => {
		const { fixture, button, theme } = await render();

		osDark().set(true);
		await fixture.whenStable();

		expect(theme.mode()).toBe('system');
		expect(button.getAttribute('aria-label')).toBe('Switch to light mode');

		button.click();
		await fixture.whenStable();
		osDark().set(false);
		await fixture.whenStable();
		osDark().set(true);
		await fixture.whenStable();

		expect(theme.mode()).toBe('light');
		expect(button.getAttribute('aria-label')).toBe('Switch to dark mode');
	});

	it('shows a mode the host forces, whatever the OS uses', async () => {
		const { button } = await render('dark');

		expect(button.getAttribute('aria-label')).toBe('Switch to light mode');
	});

	it('stops following the OS when it is destroyed', async () => {
		const { fixture } = await render();
		const removed = vi.spyOn(osDark(), 'removeEventListener');

		fixture.destroy();

		expect(removed).toHaveBeenCalledWith('change', expect.any(Function));
	});

	it('renders the new mode inside the view transition, before the new page is captured', async () => {
		const started = ViewTransitionStub.install(() =>
			Promise.reject(new DOMException('Skipped', 'AbortError')),
		);
		const { button } = await render();

		button.click();

		// No waiting: the update rendered the page while the transition ran it.
		expect(started).toHaveLength(1);
		expect(button.getAttribute('aria-label')).toBe('Switch to light mode');
		await started[0].finished;
	});
});
