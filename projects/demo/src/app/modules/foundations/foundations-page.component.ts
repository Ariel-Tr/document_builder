import { Component, computed, inject } from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import { customIcons, iconProvider, TranslatePipe, TranslationService } from 'document-builder';
import { COLOR_TOKENS } from './data/color-tokens.data';
import { DEMO_LOCALES } from './data/demo-locales.data';
import { FONT_SPECIMENS } from './data/font-specimens.data';
import { SAMPLE_DATE } from './data/sample-date.data';

/** Preview of the plugin foundations: colour tokens, fonts, icons, translations and formatting. */
@Component({
  selector: 'demo-foundations-page',
  imports: [NgIcon, TranslatePipe],
  viewProviders: [iconProvider],
  templateUrl: './foundations-page.component.html',
  styleUrl: './foundations-page.component.scss',
})
export class FoundationsPageComponent {
  private readonly translation = inject(TranslationService);

  protected readonly colorTokens = COLOR_TOKENS;
  protected readonly fontSpecimens = FONT_SPECIMENS;
  protected readonly iconNames = Object.keys(customIcons);
  protected readonly locales = DEMO_LOCALES;
  protected readonly locale = this.translation.locale;
  protected readonly direction = this.translation.direction;

  protected readonly formattedDate = computed(() =>
    this.translation.formatDate(SAMPLE_DATE, { dateStyle: 'full' }),
  );
  protected readonly formattedNumber = computed(() => this.translation.formatNumber(1234567.891));
  protected readonly formattedCurrency = computed(() =>
    this.translation.formatCurrency(1234.5, 'EUR'),
  );

  protected onLocaleChange(event: Event): void {
    const select = event.target;

    if (select instanceof HTMLSelectElement) {
      this.translation.setLocale(select.value);
    }
  }
}
