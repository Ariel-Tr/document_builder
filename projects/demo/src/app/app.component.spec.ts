import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideDocumentBuilder, ThemeService } from 'document-builder';
import { AppComponent } from './app.component';

describe('AppComponent', () => {
  beforeEach(() => {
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
    const select: HTMLSelectElement = host.querySelector('select')!;

    select.value = 'dark';
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();

    expect(TestBed.inject(ThemeService).mode()).toBe('dark');
    expect(host.dataset['docTheme']).toBe('dark');
  });
});
