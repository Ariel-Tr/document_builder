import { Directive, inject } from '@angular/core';
import { TranslationService } from '../../i18n/services/translation.service';
import { ThemeService } from '../../theme/services/theme.service';

/**
 * Marks a plugin root element: applies the theme tokens (`.doc-root`), the colour
 * mode, the text direction and the language. Every plugin view uses it as a host
 * directive; a host app can also put it on its own elements to share the theme.
 */
@Directive({
  selector: '[docRoot]',
  host: {
    class: 'doc-root',
    '[attr.data-doc-theme]': 'theme.mode()',
    '[attr.dir]': 'translation.direction()',
    '[attr.lang]': 'translation.locale()',
  },
})
export class DocRootDirective {
  protected readonly theme = inject(ThemeService);
  protected readonly translation = inject(TranslationService);
}
