import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideDocumentBuilder, ThemeService } from 'document-builder';
import { AppComponent } from './app.component';
import { MediaQueryStub } from './testing/model/media-query-stub.model';

describe('AppComponent', () => {
	beforeEach(() => {
		MediaQueryStub.install();
		TestBed.configureTestingModule({
			imports: [AppComponent],
			providers: [provideRouter([]), provideDocumentBuilder()],
		});
	});

	it('applies the plugin theme to the shell', async () => {
		const fixture = TestBed.createComponent(AppComponent);
		await fixture.whenStable();
		const host: HTMLElement = fixture.nativeElement;

		expect(host.classList).toContain('doc-root');
		expect(host.dataset['docTheme']).toBe('system');
	});

	it('switches the theme from the header', async () => {
		const fixture = TestBed.createComponent(AppComponent);
		await fixture.whenStable();
		const host: HTMLElement = fixture.nativeElement;

		host.querySelector<HTMLButtonElement>('header demo-theme-toggle button')?.click();
		await fixture.whenStable();

		expect(TestBed.inject(ThemeService).mode()).toBe('dark');
		expect(host.dataset['docTheme']).toBe('dark');
	});
});
