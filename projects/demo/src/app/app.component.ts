import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { NgIcon } from '@ng-icons/core';
import { CustomIconName, DocRootDirective, iconProvider, ThemeService } from 'document-builder';
import { THEME_MODE_OPTIONS } from './data/theme-mode-options.data';

@Component({
	selector: 'demo-root',
	imports: [RouterLink, RouterLinkActive, RouterOutlet, NgIcon],
	hostDirectives: [DocRootDirective],
	viewProviders: [iconProvider],
	templateUrl: './app.component.html',
	styleUrl: './app.component.scss',
})
export class AppComponent {
	protected readonly theme = inject(ThemeService);
	protected readonly themeOptions = THEME_MODE_OPTIONS;
	protected readonly themeIcon = computed<CustomIconName>(() => {
		const active = this.themeOptions.find((option) => option.value === this.theme.mode());

		return active?.icon ?? 'docMonitor';
	});

	protected onThemeChange(event: Event): void {
		const select = event.target;

		if (!(select instanceof HTMLSelectElement)) {
			return;
		}

		const option = this.themeOptions.find((item) => item.value === select.value);

		if (option) {
			this.theme.setMode(option.value);
		}
	}
}
