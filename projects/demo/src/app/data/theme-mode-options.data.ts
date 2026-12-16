import { IThemeModeOption } from '../interfaces/theme-mode-option.interface';

export const THEME_MODE_OPTIONS: readonly IThemeModeOption[] = [
  { value: 'system', label: 'System', icon: 'docMonitor' },
  { value: 'light', label: 'Light', icon: 'docSun' },
  { value: 'dark', label: 'Dark', icon: 'docMoon' },
];
