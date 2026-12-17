import { Component, input } from '@angular/core';
import { TranslatePipe } from '../../../i18n/pipes/translate.pipe';

/** A themed spinner with a label, announced politely to screen readers. */
@Component({
	selector: 'doc-loading-indicator',
	imports: [TranslatePipe],
	templateUrl: './loading-indicator.component.html',
	styleUrl: './loading-indicator.component.scss',
	host: { role: 'status' },
})
export class LoadingIndicatorComponent {
	/** Translation key of the label. */
	readonly labelKey = input('common.loading');
}
