import { Component, computed, inject, input, output } from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import { TranslatePipe } from '../../../i18n/pipes/translate.pipe';
import { TranslationService } from '../../../i18n/services/translation.service';
import { IconButtonComponent } from '../../../shared/components/icon-button/icon-button.component';
import { iconProvider } from '../../../shared/icons/custom-icons';
import { DESIGNER_DEFAULTS } from '../../data/designer-defaults.data';
import { DesignerViewportService } from '../../services/designer-viewport.service';
import { TemplateEditorService } from '../../services/template-editor.service';

/** The designer's toolbar: undo and redo, zoom, snapping, tab order, versions and save. */
@Component({
	selector: 'doc-designer-toolbar',
	imports: [IconButtonComponent, NgIcon, TranslatePipe],
	viewProviders: [iconProvider],
	templateUrl: './designer-toolbar.component.html',
	styleUrl: './designer-toolbar.component.scss',
})
export class DesignerToolbarComponent {
	private readonly translation = inject(TranslationService);

	protected readonly editor = inject(TemplateEditorService);
	protected readonly viewport = inject(DesignerViewportService);
	protected readonly zoomLevels = DESIGNER_DEFAULTS.zoomLevels;

	readonly leftOpen = input(false);
	readonly rightOpen = input(false);

	readonly save = output<void>();
	readonly openVersions = output<void>();
	readonly toggleLeft = output<void>();
	readonly toggleRight = output<void>();

	protected readonly title = computed(() => {
		this.editor.revision();
		const name = this.editor.template()?.name.trim() ?? '';

		if (name === '') {
			return this.translation.translate('designer.untitled');
		}

		return name;
	});

	protected readonly undoLabel = computed(() =>
		this.actionLabel('designer.toolbar.undo', this.editor.undoLabelKey()),
	);

	protected readonly redoLabel = computed(() =>
		this.actionLabel('designer.toolbar.redo', this.editor.redoLabelKey()),
	);

	protected readonly zoomValue = computed(() => String(this.viewport.zoom()));

	/** The fixed level matching the current zoom, so the select can show it. */
	protected readonly hasLevel = computed(() =>
		this.zoomLevels.some((level) => String(level) === this.zoomValue()),
	);

	protected readonly hasVersions = computed(() => {
		this.editor.revision();

		return (this.editor.template()?.version ?? 0) > 0;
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

	private actionLabel(key: string, actionKey: string | null): string {
		if (actionKey === null) {
			return this.translation.translate(key);
		}

		return `${this.translation.translate(key)}: ${this.translation.translate(actionKey)}`;
	}
}
