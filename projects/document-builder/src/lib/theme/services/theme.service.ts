import { inject, Injectable, signal } from '@angular/core';
import { DOCUMENT_BUILDER_CONFIG } from '../../config/data/document-builder-config.data';
import { DEFAULT_THEME_MODE } from '../data/default-theme-mode.data';
import { ThemeMode } from '../types/theme-mode.type';

/** Holds the colour mode that every plugin root element applies. */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly config = inject(DOCUMENT_BUILDER_CONFIG, { optional: true });
  private readonly modeState = signal<ThemeMode>(this.config?.theme ?? DEFAULT_THEME_MODE);

  readonly mode = this.modeState.asReadonly();

  setMode(mode: ThemeMode): void {
    this.modeState.set(mode);
  }
}
