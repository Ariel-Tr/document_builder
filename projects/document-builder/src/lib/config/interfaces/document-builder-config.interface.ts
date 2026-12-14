import { TranslationDictionary } from '../../i18n/types/translation-dictionary.type';
import { ThemeMode } from '../../theme/types/theme-mode.type';

/**
 * Options the host app passes to `provideDocumentBuilder()`.
 * Later phases add the store, renderer and element options.
 */
export interface IDocumentBuilderConfig {
  /** Colour mode for every plugin view. Defaults to `system`. */
  readonly theme?: ThemeMode;
  /** BCP 47 locale tag such as `en`, `en-GB` or `ar-EG`. Defaults to `en`. */
  readonly locale?: string;
  /**
   * Extra languages and overrides, keyed by language (`de`) or full locale (`de-CH`) tag.
   * A key under `en` overrides the built-in English text. Missing keys fall back to English.
   */
  readonly translations?: Readonly<Record<string, TranslationDictionary>>;
}
