import { Component, computed, inject, input, output } from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import {
	BoundFieldElement,
	DateElement,
	DocumentElement,
	ImageElement,
} from 'document-builder/core';
import { TranslatePipe } from '../../../i18n/pipes/translate.pipe';
import { TranslationService } from '../../../i18n/services/translation.service';
import { BottomSheetComponent } from '../../../shared/components/bottom-sheet/bottom-sheet.component';
import { iconProvider } from '../../../shared/icons/custom-icons';
import { FillerImageService } from '../../services/filler-image.service';
import { FillerInputService } from '../../services/filler-input.service';
import { FillerOverlayService } from '../../services/filler-overlay.service';
import { FillerSessionService } from '../../services/filler-session.service';

/** On a phone, an element's input in a bottom sheet: its text, date or image. */
@Component({
	selector: 'doc-filler-input-sheet',
	imports: [BottomSheetComponent, NgIcon, TranslatePipe],
	viewProviders: [iconProvider],
	templateUrl: './filler-input-sheet.component.html',
	styleUrl: './filler-input-sheet.component.scss',
})
export class FillerInputSheetComponent {
	private readonly session = inject(FillerSessionService);
	private readonly inputs = inject(FillerInputService);
	private readonly translation = inject(TranslationService);
	protected readonly overlay = inject(FillerOverlayService);
	protected readonly images = inject(FillerImageService);

	/** The element whose input is open; the sheet is open while there is one. */
	readonly element = input<DocumentElement | null>(null);
	readonly closed = output<void>();

	protected readonly kind = computed(() => this.element()?.inputKind() ?? null);

	protected readonly heading = computed(() => {
		const element = this.element();

		if (!element) {
			return '';
		}

		const label = element.common.label.trim();

		if (label !== '') {
			return label;
		}

		return this.translation.translate(`element.${element.type}`);
	});

	protected readonly text = computed(() => {
		this.session.revision();
		const element = this.element();

		if (element instanceof BoundFieldElement) {
			return this.inputs.text(element);
		}

		return '';
	});

	protected readonly date = computed(() => {
		this.session.revision();
		const element = this.element();

		if (element instanceof DateElement) {
			return this.inputs.date(element);
		}

		return '';
	});

	protected readonly hasImage = computed(() => {
		this.session.revision();
		const element = this.element();

		return element !== null && this.session.input(element.id) !== null;
	});

	protected onText(event: Event): void {
		const target = event.target;
		const element = this.element();

		if (target instanceof HTMLTextAreaElement && element instanceof BoundFieldElement) {
			this.inputs.setText(element, target.value);
		}
	}

	protected onDate(event: Event): void {
		const target = event.target;
		const element = this.element();

		if (target instanceof HTMLInputElement && element instanceof DateElement) {
			this.inputs.setDate(element, target.value);
			// A refused date isn't kept, so the input shows what the document has.
			target.value = this.inputs.date(element);
		}
	}

	protected async onFile(event: Event): Promise<void> {
		const target = event.target;
		const element = this.element();

		if (!(target instanceof HTMLInputElement) || !(element instanceof ImageElement)) {
			return;
		}

		const file = target.files?.[0];

		target.value = '';

		if (file) {
			this.overlay.notices.set(await this.images.add(element, file));
		}
	}

	protected removeImage(): void {
		const element = this.element();

		if (element instanceof ImageElement) {
			this.images.remove(element);
		}
	}
}
