import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { DocRootDirective } from 'document-builder';
import { ThemeToggleComponent } from './modules/theme/theme-toggle.component';

@Component({
	selector: 'demo-root',
	imports: [RouterLink, RouterLinkActive, RouterOutlet, ThemeToggleComponent],
	hostDirectives: [DocRootDirective],
	templateUrl: './app.component.html',
	styleUrl: './app.component.scss',
})
export class AppComponent {}
