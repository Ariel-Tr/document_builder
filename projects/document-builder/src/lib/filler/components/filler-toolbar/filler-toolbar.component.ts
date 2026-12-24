import { Component, computed, ElementRef, inject, output, viewChild } from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import { DocumentExportService } from '../../../export/services/document-export.service';
import { TranslatePipe } from '../../../i18n/pipes/translate.pipe';
import { TranslationService } from '../../../i18n/services/translation.service';
import { IconButtonComponent } from '../../../shared/components/icon-button/icon-button.component';
import { iconProvider } from '../../../shared/icons/custom-icons';
import { FILLER_DEFAULTS } from '../../data/filler-defaults.data';
import { FillerSessionService } from '../../services/filler-session.service';
import { FillerViewportService } from '../../services/filler-viewport.service';

/**
 * The filler's toolbar: the template name, how many required fields are left (a click
 * moves to the next one), the save status with Retry, zoom, Save draft and Complete.
 * A completed document shows when it was completed instead, and Download PDF when the
 * host provides a PDF renderer.
 */
@Component({
	selector: 'doc-filler-toolbar',
	imports: [IconButtonComponent, NgIcon, TranslatePipe],
	viewProviders: [iconProvider],
	templateUrl: './filler-toolbar.component.html',
	styleUrl: './filler-toolbar.component.scss',
})
export class FillerToolbarComponent {
	private readonly translation = inject(TranslationService);

	protected readonly session = inject(FillerSessionService);
	protected readonly viewport = inject(FillerViewportService);
	protected readonly exporter = inject(DocumentExportService);
	protected readonly zoomLevels = FILLER_DEFAULTS.zoomLevels;

	readonly nextRequired = output<void>();
	readonly complete = output<void>();
	readonly download = output<void>();

	private readonly completedStatus = viewChild<ElementRef<HTMLElement>>('completedStatus');

	protected readonly title = computed(() => {
		const name = this.session.template()?.name.trim() ?? '';

		if (name === '') {
			return this.translation.translate('filler.untitled');
		}

		return name;
	});

	/** Elements that still stop Complete. */
	protected readonly left = computed(
		() => new Set(this.session.problems().map((problem) => problem.elementId)).size,
	);

	protected readonly leftLabel = computed(() => {
		const count = this.left();

		if (count === 1) {
			return this.translation.translate('filler.toolbar.leftOne');
		}

		return this.translation.translate('filler.toolbar.left', { count });
	});

	protected readonly completedOn = computed(() => {
		const at = this.session.completedAt();

		if (at === null) {
			return '';
		}

		const date = new Intl.DateTimeFormat(this.translation.locale(), {
			dateStyle: 'medium',
			timeStyle: 'short',
		}).format(new Date(at));

		return this.translation.translate('filler.toolbar.completedOn', { date });
	});

	protected readonly zoomValue = computed(() => String(this.viewport.zoom()));

	/** A zoom pinch zoom set between the fixed levels, so the select can show it. */
	protected readonly customLevel = computed(() => {
		const zoom = this.viewport.zoom();

		if (typeof zoom !== 'number' || this.zoomLevels.some((level) => level === zoom)) {
			return null;
		}

		return zoom;
	});

	protected onZoom(event: Event): void {
		const select = event.target;

		if (!(select instanceof HTMLSelectElement)) {
			return;
		}

		if (select.value === 'fit-width' || select.value === 'fit-page') {
			this.viewport.zoom.set(select.value);

			return;
		}

		this.viewport.zoom.set(Number(select.value));
	}

	protected retry(): void {
		void this.session.save();
	}

	/** Moves focus to the completion date, which takes the place of Complete. */
	focusCompleted(): void {
		this.completedStatus()?.nativeElement.focus();
	}
}
