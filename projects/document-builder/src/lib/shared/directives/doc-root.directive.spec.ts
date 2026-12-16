import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TranslationService } from '../../i18n/services/translation.service';
import { ThemeService } from '../../theme/services/theme.service';
import { DocRootDirective } from './doc-root.directive';

@Component({
  imports: [DocRootDirective],
  template: `<section docRoot></section>`,
})
class HostComponent {}

describe('DocRootDirective', () => {
  it('applies the theme class, colour mode, direction and language', async () => {
    const fixture = TestBed.createComponent(HostComponent);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement.querySelector('section');

    expect(root.classList).toContain('doc-root');
    expect(root.dataset['docTheme']).toBe('system');
    expect(root.dir).toBe('ltr');
    expect(root.lang).toBe('en');

    TestBed.inject(ThemeService).setMode('dark');
    TestBed.inject(TranslationService).setLocale('ar-EG');
    await fixture.whenStable();

    expect(root.dataset['docTheme']).toBe('dark');
    expect(root.dir).toBe('rtl');
    expect(root.lang).toBe('ar-EG');
  });
});
