import { Component, input, output } from '@angular/core';

/**
 * An on/off switch with its label projected next to it.
 *
 * `<doc-toggle [checked]="snap()" (checkedChange)="setSnap($event)">Snap to grid</doc-toggle>`
 */
@Component({
	selector: 'doc-toggle',
	templateUrl: './toggle.component.html',
	styleUrl: './toggle.component.scss',
})
export class ToggleComponent {
	private static nextId = 0;

	readonly checked = input.required<boolean>();
	readonly disabled = input(false);
	readonly checkedChange = output<boolean>();

	protected readonly labelId = `doc-toggle-${ToggleComponent.nextId++}`;

	protected toggle(): void {
		if (!this.disabled()) {
			this.checkedChange.emit(!this.checked());
		}
	}
}
