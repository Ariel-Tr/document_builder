import { Component, computed, inject, signal } from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import { PageFormat, PageOrientation, WatermarkElement } from 'document-builder/core';
import { TranslatePipe } from '../../../i18n/pipes/translate.pipe';
import { TranslationService } from '../../../i18n/services/translation.service';
import { NumberFieldComponent } from '../../../shared/components/number-field/number-field.component';
import { iconProvider } from '../../../shared/icons/custom-icons';
import { DesignerActionsService } from '../../services/designer-actions.service';
import { DesignerSelectionService } from '../../services/designer-selection.service';
import { TemplateEditorService } from '../../services/template-editor.service';

/** Shown when nothing is selected: the template's settings, the current page and the watermarks. */
@Component({
	selector: 'doc-document-settings',
	imports: [NgIcon, NumberFieldComponent, TranslatePipe],
	viewProviders: [iconProvider],
	templateUrl: './document-settings.component.html',
	styleUrl: './document-settings.component.scss',
})
export class DocumentSettingsComponent {
	private readonly editor = inject(TemplateEditorService);
	private readonly selection = inject(DesignerSelectionService);
	private readonly translation = inject(TranslationService);

	protected readonly actions = inject(DesignerActionsService);
	protected readonly hostPageLimit = this.editor.hostPageLimit;
	protected readonly orientations: readonly PageOrientation[] = ['portrait', 'landscape'];

	/** The page limit while it is being typed; it is saved when the field loses focus. */
	private readonly pendingLimit = signal<number | null | undefined>(undefined);

	protected readonly template = computed(() => {
		this.editor.revision();
		const template = this.editor.template();

		if (!template) {
			return null;
		}

		return { name: template.name, pageLimit: template.pageLimit, version: template.version };
	});

	protected readonly page = computed(() => {
		const pages = this.editor.pages();
		const index = pages.findIndex((page) => page.id === this.selection.activePageId());
		const page = pages[index];

		if (!page) {
			return null;
		}

		return {
			id: page.id,
			number: index + 1,
			format: page.format,
			orientation: page.orientation,
			imported: page.backgroundAssetId !== null,
		};
	});

	protected readonly formats = computed<readonly PageFormat[]>(() => {
		if (this.page()?.format === 'custom') {
			return ['a4', 'letter', 'custom'];
		}

		return ['a4', 'letter'];
	});

	protected readonly watermarks = computed(() =>
		this.editor.watermarks().map((watermark) => ({
			id: watermark.id,
			name: this.watermarkName(watermark),
		})),
	);

	protected onName(event: Event): void {
		const target = event.target;

		if (target instanceof HTMLInputElement) {
			this.actions.updateTemplate({ name: target.value });
		}
	}

	protected onLimit(value: number | null): void {
		if (value === null) {
			this.pendingLimit.set(null);

			return;
		}

		this.pendingLimit.set(Math.max(1, Math.round(value)));
	}

	protected saveLimit(): void {
		const limit = this.pendingLimit();
		this.pendingLimit.set(undefined);

		if (limit !== undefined && limit !== this.template()?.pageLimit) {
			this.actions.updateTemplate({ pageLimit: limit });
		}
	}

	protected onFormat(pageId: string, event: Event): void {
		const value = DocumentSettingsComponent.selected(event);
		const format = this.formats().find((item) => item === value);

		if (format) {
			this.actions.updatePage(pageId, { format });
		}
	}

	protected onOrientation(pageId: string, event: Event): void {
		const value = DocumentSettingsComponent.selected(event);
		const orientation = this.orientations.find((item) => item === value);

		if (orientation) {
			this.actions.updatePage(pageId, { orientation });
		}
	}

	protected removeBackground(pageId: string): void {
		this.actions.updatePage(pageId, { backgroundAssetId: null });
	}

	protected selectWatermark(id: string): void {
		this.selection.select(id);
	}

	protected addWatermark(): void {
		this.actions.addElement('watermark');
	}

	private static selected(event: Event): string | null {
		const target = event.target;

		if (target instanceof HTMLSelectElement) {
			return target.value;
		}

		return null;
	}

	private watermarkName(watermark: WatermarkElement): string {
		const label = watermark.common.label.trim();

		if (label !== '') {
			return label;
		}

		if (watermark.props.content === 'text' && watermark.props.text.trim() !== '') {
			return watermark.props.text.trim();
		}

		return this.translation.translate(`property.watermarkContent.${watermark.props.content}`);
	}
}
