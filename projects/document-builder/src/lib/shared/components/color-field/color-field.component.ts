import { Component, computed, input, output } from '@angular/core';
import { HEX_COLOR_PATTERN } from 'document-builder/core';
import { TranslatePipe } from '../../../i18n/pipes/translate.pipe';
import { IconButtonComponent } from '../icon-button/icon-button.component';

/**
 * A colour swatch with a hex box. When `nullable`, a clear button sets "no colour"
 * (`null`). Emits `valueChange` while editing and `editEnd` when the edit is done.
 */
@Component({
	selector: 'doc-color-field',
	imports: [IconButtonComponent, TranslatePipe],
	templateUrl: './color-field.component.html',
	styleUrl: './color-field.component.scss',
})
export class ColorFieldComponent {
	readonly value = input.required<string | null>();
	readonly label = input.required<string>();
	readonly fieldId = input<string | null>(null);
	readonly nullable = input(false);
	readonly disabled = input(false);

	readonly valueChange = output<string | null>();
	readonly editEnd = output<void>();

	/** The swatch only takes `#rrggbb`, so short forms are expanded and alpha is dropped. */
	protected readonly swatch = computed(() => ColorFieldComponent.toSwatch(this.value()));

	protected onSwatchInput(event: Event): void {
		const target = event.target;

		if (target instanceof HTMLInputElement) {
			this.valueChange.emit(target.value.toLowerCase());
		}
	}

	protected onHexChange(event: Event): void {
		const target = event.target;

		if (!(target instanceof HTMLInputElement)) {
			return;
		}

		let text = target.value.trim().toLowerCase();

		if (text !== '' && !text.startsWith('#')) {
			text = `#${text}`;
		}

		if (HEX_COLOR_PATTERN.test(text)) {
			this.valueChange.emit(text);
		} else {
			target.value = this.value() ?? '';
		}

		this.editEnd.emit();
	}

	protected clear(): void {
		this.valueChange.emit(null);
		this.editEnd.emit();
	}

	private static toSwatch(value: string | null): string {
		if (value === null || !HEX_COLOR_PATTERN.test(value)) {
			return '#ffffff';
		}

		const digits = value.slice(1);

		if (digits.length <= 4) {
			return `#${[...digits.slice(0, 3)].map((digit) => digit + digit).join('')}`;
		}

		return `#${digits.slice(0, 6)}`;
	}
}
