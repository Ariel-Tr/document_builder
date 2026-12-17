import { Component, input } from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import { CustomIconName, iconProvider } from '../../icons/custom-icons';
import { TooltipAlign } from '../../types/tooltip-align.type';

/**
 * A button that shows only an icon. `label` is its accessible name and its tooltip.
 *
 * `<button doc-icon-button icon="docUndo" [label]="'designer.toolbar.undo' | docTranslate"></button>`
 */
@Component({
	selector: 'button[doc-icon-button]',
	imports: [NgIcon],
	viewProviders: [iconProvider],
	templateUrl: './icon-button.component.html',
	styleUrl: './icon-button.component.scss',
	host: {
		class: 'ghost icon',
		type: 'button',
		'[attr.aria-label]': 'label()',
		'[attr.data-tooltip]': 'label()',
		'[attr.aria-pressed]': 'pressed()',
		'[class.tooltip-start]': "tooltip() === 'start'",
		'[class.tooltip-end]': "tooltip() === 'end'",
	},
})
export class IconButtonComponent {
	readonly icon = input.required<CustomIconName>();
	readonly label = input.required<string>();
	/** For toggle buttons, whether the toggle is on. `null` for ordinary buttons. */
	readonly pressed = input<boolean | null>(null);
	/** Use `start` or `end` for buttons at an edge, so the tooltip isn't cut off. */
	readonly tooltip = input<TooltipAlign>('center');
}
