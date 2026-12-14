import { CustomIconName, ThemeMode } from 'document-builder';

export interface IThemeModeOption {
  readonly value: ThemeMode;
  readonly label: string;
  readonly icon: CustomIconName;
}
