import { IColorToken } from '../interfaces/color-token.interface';

const TOKEN_NAMES = [
  '--doc-bg',
  '--doc-surface',
  '--doc-surface-alt',
  '--doc-border',
  '--doc-text',
  '--doc-text-soft',
  '--doc-text-muted',
  '--doc-accent',
  '--doc-button-bg',
  '--doc-button-text',
  '--doc-page',
];

export const COLOR_TOKENS: readonly IColorToken[] = TOKEN_NAMES.map((name) => ({
  name,
  value: `var(${name})`,
}));
