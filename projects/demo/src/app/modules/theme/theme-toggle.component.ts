import { DOCUMENT } from '@angular/common';
import {
	ApplicationRef,
	Component,
	computed,
	DestroyRef,
	ElementRef,
	inject,
	signal,
	viewChild,
} from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import { iconProvider, ThemeService } from 'document-builder';
import { ThemeReveal } from './model/theme-reveal.model';
import { ColorMode } from './types/color-mode.type';

/**
 * The demo header's light/dark button. It starts in the OS mode and follows it until clicked; a
 * click forces the other mode. The icon shows the mode a click switches to.
 */
@Component({
	selector: 'demo-theme-toggle',
	imports: [NgIcon],
	viewProviders: [iconProvider],
	templateUrl: './theme-toggle.component.html',
	styleUrl: './theme-toggle.component.scss',
})
export class ThemeToggleComponent {
	private readonly theme = inject(ThemeService);
	private readonly appRef = inject(ApplicationRef);
	private readonly destroyRef = inject(DestroyRef);
	private readonly document = inject(DOCUMENT);
	private readonly reveal = new ThemeReveal(this.document);
	private readonly button = viewChild.required<ElementRef<HTMLButtonElement>>('button');
	private readonly osPrefersDark = signal(false);

	/** The mode on screen: the OS mode until a mode is forced. */
	protected readonly shown = computed<ColorMode>(() => {
		const mode = this.theme.mode();

		if (mode !== 'system') {
			return mode;
		}

		if (this.osPrefersDark()) {
			return 'dark';
		}

		return 'light';
	});

	/** The mode a click switches to. */
	protected readonly next = computed<ColorMode>(() => {
		if (this.shown() === 'dark') {
			return 'light';
		}

		return 'dark';
	});

	protected readonly label = computed(() => `Switch to ${this.next()} mode`);

	constructor() {
		this.followOs();
	}

	protected toggle(): void {
		const mode = this.next();

		void this.reveal.run(this.button().nativeElement, mode, () => {
			this.theme.setMode(mode);
			// Render now, so the view transition captures the page in the new mode.
			this.appRef.tick();
		});
	}

	private followOs(): void {
		const query = this.document.defaultView?.matchMedia('(prefers-color-scheme: dark)');

		if (!query) {
			return;
		}

		const update = (): void => this.osPrefersDark.set(query.matches);

		update();
		query.addEventListener('change', update);
		this.destroyRef.onDestroy(() => query.removeEventListener('change', update));
	}
}
