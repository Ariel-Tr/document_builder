import { Component, effect, ElementRef, input, output, viewChild } from '@angular/core';

/**
 * A number box with an optional unit. It emits `valueChange` while the user types a
 * valid number and `editEnd` when the box loses focus, so callers can group one edit
 * into one undo step.
 */
@Component({
	selector: 'doc-number-field',
	templateUrl: './number-field.component.html',
	styleUrl: './number-field.component.scss',
})
export class NumberFieldComponent {
	readonly value = input.required<number | null>();
	/** Accessible name, when no `<label>` points at the field. */
	readonly label = input<string | null>(null);
	readonly fieldId = input<string | null>(null);
	readonly min = input<number | null>(null);
	readonly max = input<number | null>(null);
	readonly step = input<number | null>(null);
	readonly unit = input<string | null>(null);
	/** Whether an empty box is allowed; it emits `null`. */
	readonly nullable = input(false);
	readonly disabled = input(false);

	readonly valueChange = output<number | null>();
	readonly editEnd = output<void>();

	private readonly box = viewChild.required<ElementRef<HTMLInputElement>>('box');

	constructor() {
		// Write outside values into the box, but never undo what the user is typing.
		effect(() => {
			const value = this.value();
			const element = this.box().nativeElement;
			const typing = document.activeElement === element;

			if (typing && NumberFieldComponent.parse(element.value) === value) {
				return;
			}

			element.value = NumberFieldComponent.format(value);
		});
	}

	protected onInput(): void {
		const text = this.box().nativeElement.value.trim();

		if (text === '') {
			if (this.nullable()) {
				this.valueChange.emit(null);
			}

			return;
		}

		const value = NumberFieldComponent.parse(text);

		if (value !== null) {
			this.valueChange.emit(this.clamp(value));
		}
	}

	protected onBlur(): void {
		this.box().nativeElement.value = NumberFieldComponent.format(this.value());
		this.editEnd.emit();
	}

	private clamp(value: number): number {
		const min = this.min() ?? Number.NEGATIVE_INFINITY;
		const max = this.max() ?? Number.POSITIVE_INFINITY;

		return Math.min(max, Math.max(min, value));
	}

	private static parse(text: string): number | null {
		const value = Number(text);

		if (text.trim() === '' || !Number.isFinite(value)) {
			return null;
		}

		return value;
	}

	/** At most two decimals, without trailing zeros. */
	private static format(value: number | null): string {
		if (value === null) {
			return '';
		}

		return String(Math.round(value * 100) / 100);
	}
}
