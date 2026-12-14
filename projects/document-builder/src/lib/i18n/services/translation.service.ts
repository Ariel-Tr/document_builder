import { computed, inject, Injectable, signal } from '@angular/core';
import { DOCUMENT_BUILDER_CONFIG } from '../../config/data/document-builder-config.data';
import { DEFAULT_LOCALE } from '../data/default-locale.data';
import { RTL_LANGUAGES } from '../data/rtl-languages.data';
import { TRANSLATION_PLACEHOLDER_PATTERN } from '../data/translation-placeholder-pattern.data';
import EN_TRANSLATIONS from '../translations/en.json';
import { TextDirection } from '../types/text-direction.type';
import { TranslationDictionary } from '../types/translation-dictionary.type';
import { TranslationParams } from '../types/translation-params.type';

/**
 * Runtime translations and locale-aware formatting for every plugin view.
 *
 * Lookup order for a key: host text for the full locale (`de-CH`), then for the
 * language (`de`), then host overrides for English, then the built-in English text.
 * A key with no text anywhere is returned as-is.
 */
@Injectable({ providedIn: 'root' })
export class TranslationService {
  private readonly config = inject(DOCUMENT_BUILDER_CONFIG, { optional: true });
  private readonly localeState = signal(
    this.normaliseLocale(this.config?.locale ?? DEFAULT_LOCALE),
  );

  readonly locale = this.localeState.asReadonly();
  readonly language = computed(() => new Intl.Locale(this.locale()).language);
  readonly direction = computed<TextDirection>(() => this.resolveDirection(this.language()));

  private readonly dictionary = computed(() =>
    this.buildDictionary(this.locale(), this.language()),
  );

  /** Switches language at runtime. An invalid tag falls back to English. */
  setLocale(locale: string): void {
    this.localeState.set(this.normaliseLocale(locale));
  }

  translate(key: string, params?: TranslationParams): string {
    const text = this.dictionary()[key] ?? key;

    if (!params) {
      return text;
    }

    return text.replace(TRANSLATION_PLACEHOLDER_PATTERN, (placeholder: string, name: string) => {
      const value = params[name];

      if (value === undefined) {
        return placeholder;
      }

      return String(value);
    });
  }

  formatDate(value: Date, options?: Intl.DateTimeFormatOptions): string {
    return new Intl.DateTimeFormat(this.locale(), options).format(value);
  }

  formatNumber(value: number, options?: Intl.NumberFormatOptions): string {
    return new Intl.NumberFormat(this.locale(), options).format(value);
  }

  /** `currency` is an ISO 4217 code such as `EUR` or `USD`. */
  formatCurrency(value: number, currency: string, options?: Intl.NumberFormatOptions): string {
    return this.formatNumber(value, { ...options, style: 'currency', currency });
  }

  private buildDictionary(locale: string, language: string): TranslationDictionary {
    const hostTranslations = this.config?.translations ?? {};

    return {
      ...EN_TRANSLATIONS,
      ...hostTranslations[DEFAULT_LOCALE],
      ...hostTranslations[language],
      ...hostTranslations[locale],
    };
  }

  private resolveDirection(language: string): TextDirection {
    if (RTL_LANGUAGES.includes(language)) {
      return 'rtl';
    }

    return 'ltr';
  }

  private normaliseLocale(locale: string): string {
    try {
      return Intl.getCanonicalLocales(locale)[0] ?? DEFAULT_LOCALE;
    } catch {
      return DEFAULT_LOCALE;
    }
  }
}
