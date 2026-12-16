import { TestBed } from '@angular/core/testing';
import { provideDocumentBuilder } from '../../config/provide-document-builder';
import { IDocumentBuilderConfig } from '../../config/interfaces/document-builder-config.interface';
import { TranslationService } from './translation.service';

function setup(config: IDocumentBuilderConfig): TranslationService {
  TestBed.configureTestingModule({ providers: [provideDocumentBuilder(config)] });
  return TestBed.inject(TranslationService);
}

describe('TranslationService', () => {
  it('uses English when the host gives no config', () => {
    const service = TestBed.inject(TranslationService);

    expect(service.locale()).toBe('en');
    expect(service.translate('common.loading')).toBe('Loading…');
  });

  it('returns the key when no text exists for it', () => {
    const service = setup({});

    expect(service.translate('missing.key')).toBe('missing.key');
  });

  it('lets the host override the built-in English text', () => {
    const service = setup({ translations: { en: { 'common.retry': 'Retry' } } });

    expect(service.translate('common.retry')).toBe('Retry');
  });

  it('prefers full-locale text, then language text, then English', () => {
    const service = setup({
      locale: 'de-CH',
      translations: {
        de: { 'common.error': 'Fehler', 'common.retry': 'Erneut versuchen' },
        'de-CH': { 'common.error': 'Fehler (CH)' },
      },
    });

    expect(service.translate('common.error')).toBe('Fehler (CH)');
    expect(service.translate('common.retry')).toBe('Erneut versuchen');
    expect(service.translate('common.loading')).toBe('Loading…');
  });

  it('fills placeholders and leaves unknown ones in place', () => {
    const service = setup({ translations: { en: { greeting: 'Hello {{name}}, {{missing}}' } } });

    expect(service.translate('greeting', { name: 'Ada' })).toBe('Hello Ada, {{missing}}');
  });

  it('switches language at runtime', () => {
    const service = setup({ translations: { de: { 'common.retry': 'Erneut versuchen' } } });

    service.setLocale('de');

    expect(service.translate('common.retry')).toBe('Erneut versuchen');
  });

  it('canonicalises locale tags', () => {
    const service = setup({});

    service.setLocale('en-za');

    expect(service.locale()).toBe('en-ZA');
    expect(service.language()).toBe('en');
  });

  it('falls back to English for an invalid locale tag', () => {
    const service = setup({ locale: 'not a locale!' });

    expect(service.locale()).toBe('en');
  });

  it('reports right-to-left direction for right-to-left languages', () => {
    const service = setup({ locale: 'ar-EG' });

    expect(service.direction()).toBe('rtl');

    service.setLocale('en');

    expect(service.direction()).toBe('ltr');
  });

  it('formats numbers, currency and dates with the active locale', () => {
    const service = setup({ locale: 'de-DE' });

    expect(service.formatNumber(1234.5)).toBe('1.234,5');
    expect(service.formatCurrency(5, 'EUR')).toBe('5,00 €');
    expect(service.formatDate(new Date(2026, 11, 14), { dateStyle: 'short' })).toBe('14.12.26');
  });
});
