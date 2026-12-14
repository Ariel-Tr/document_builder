import { inject, Pipe, PipeTransform } from '@angular/core';
import { TranslationService } from '../services/translation.service';
import { TranslationParams } from '../types/translation-params.type';

/**
 * `{{ 'common.loading' | docTranslate }}`
 *
 * Impure so the text updates when the locale signal changes.
 */
@Pipe({ name: 'docTranslate', pure: false })
export class TranslatePipe implements PipeTransform {
  private readonly translation = inject(TranslationService);

  transform(key: string, params?: TranslationParams): string {
    return this.translation.translate(key, params);
  }
}
