import { ThemeMode } from 'document-builder';

/** A mode the page is actually shown in: `system` resolves to one of these. */
export type ColorMode = Exclude<ThemeMode, 'system'>;
