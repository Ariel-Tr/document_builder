/*
 * Public API of `document-builder`.
 * Internal code imports by direct file path; this file is only the package entry point.
 */

export * from './lib/config/provide-document-builder';
export * from './lib/config/interfaces/document-builder-config.interface';
export * from './lib/config/data/document-builder-config.data';

export * from './lib/theme/types/theme-mode.type';
export * from './lib/theme/services/theme.service';

export * from './lib/i18n/types/translation-dictionary.type';
export * from './lib/i18n/types/translation-params.type';
export * from './lib/i18n/types/text-direction.type';
export * from './lib/i18n/services/translation.service';
export * from './lib/i18n/pipes/translate.pipe';

export * from './lib/shared/directives/doc-root.directive';
export * from './lib/shared/icons/custom-icons';
