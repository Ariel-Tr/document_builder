import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideDocumentBuilder } from '../../config/provide-document-builder';
import { TranslationService } from '../services/translation.service';
import { TranslatePipe } from './translate.pipe';

@Component({
  imports: [TranslatePipe],
  template: `{{ 'greeting' | docTranslate: { name: 'Ada' } }}`,
})
class HostComponent {}

describe('TranslatePipe', () => {
  it('renders translated text and updates when the locale changes', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideDocumentBuilder({
          translations: { en: { greeting: 'Hello {{name}}' }, de: { greeting: 'Hallo {{name}}' } },
        }),
      ],
    });
    const fixture = TestBed.createComponent(HostComponent);
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent.trim()).toBe('Hello Ada');

    TestBed.inject(TranslationService).setLocale('de');
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent.trim()).toBe('Hallo Ada');
  });
});
