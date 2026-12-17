import { Component, computed, ElementRef, inject, signal, viewChildren } from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import { FieldType, IElementDefinition, IFieldDefinition } from 'document-builder/core';
import { ElementCatalogService } from '../../../elements/services/element-catalog.service';
import { TranslatePipe } from '../../../i18n/pipes/translate.pipe';
import { TranslationService } from '../../../i18n/services/translation.service';
import { CustomIconName, iconProvider } from '../../../shared/icons/custom-icons';
import { DESIGNER_DEFAULTS } from '../../data/designer-defaults.data';
import { ELEMENT_ICONS } from '../../data/element-icons.data';
import { FIELD_TYPE_ICONS } from '../../data/field-type-icons.data';
import { IGenerateResult } from '../../interfaces/generate-result.interface';
import { DesignerActionsService } from '../../services/designer-actions.service';
import { DesignerSchemaService } from '../../services/designer-schema.service';
import { PaletteDragService } from '../../services/palette-drag.service';
import { TemplateEditorService } from '../../services/template-editor.service';
import { LibraryTab } from '../../types/library-tab.type';
import { PaletteItem } from '../../types/palette-item.type';

/** A pointer pressed on a palette item; it becomes a drag once it moves far enough. */
interface IPress {
	readonly item: PaletteItem;
	readonly label: string;
	readonly x: number;
	readonly y: number;
	dragging: boolean;
}

/**
 * The designer's left panel: the element palette and the host's data fields. Click an
 * item (or press Enter) to add it to the current page, or drag it onto a page.
 */
@Component({
	selector: 'doc-designer-library',
	imports: [NgIcon, TranslatePipe],
	viewProviders: [iconProvider],
	templateUrl: './designer-library.component.html',
	styleUrl: './designer-library.component.scss',
})
export class DesignerLibraryComponent {
	private readonly catalog = inject(ElementCatalogService);
	private readonly schema = inject(DesignerSchemaService);
	private readonly editor = inject(TemplateEditorService);
	private readonly actions = inject(DesignerActionsService);
	private readonly drag = inject(PaletteDragService);
	private readonly translation = inject(TranslationService);
	private press: IPress | null = null;
	private suppressClick = false;

	private readonly tabButtons = viewChildren<ElementRef<HTMLButtonElement>>('tabButton');

	protected readonly tab = signal<LibraryTab>('elements');
	protected readonly definitions = this.catalog.definitions();
	protected readonly fields = this.schema.fields;
	protected readonly schemaError = this.schema.error;
	protected readonly generated = signal<IGenerateResult | null>(null);

	protected readonly usedPaths = computed(() => {
		this.editor.revision();

		return new Set(this.editor.template()?.boundPaths() ?? []);
	});

	protected readonly skippedLabels = computed(() =>
		(this.generated()?.skipped ?? []).map((field) => field.label).join(', '),
	);

	protected elementIcon(definition: IElementDefinition): CustomIconName {
		return ELEMENT_ICONS[definition.type] ?? 'docSquare';
	}

	protected fieldIcon(type: FieldType): CustomIconName {
		return FIELD_TYPE_ICONS[type];
	}

	protected elementItem(definition: IElementDefinition): PaletteItem {
		return { kind: 'element', type: definition.type };
	}

	protected fieldItem(field: IFieldDefinition): PaletteItem {
		return { kind: 'field', field };
	}

	protected onTabKey(event: KeyboardEvent): void {
		if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
			event.preventDefault();
			this.selectTab(this.otherTab());
		}
	}

	protected selectTab(tab: LibraryTab): void {
		this.tab.set(tab);
		this.tabButtons()
			.find((button) => button.nativeElement.id === this.tabId(tab))
			?.nativeElement.focus();
	}

	/** Only the selected tab is in the tab order; arrow keys move between tabs. */
	protected tabIndexFor(tab: LibraryTab): number {
		if (this.tab() === tab) {
			return 0;
		}

		return -1;
	}

	protected tabId(tab: LibraryTab): string {
		return `doc-library-tab-${tab}`;
	}

	protected onPointerDown(event: PointerEvent, item: PaletteItem, label: string): void {
		const target = event.currentTarget;

		if (event.button !== 0 || !(target instanceof HTMLElement)) {
			return;
		}

		target.setPointerCapture(event.pointerId);
		this.press = { item, label, x: event.clientX, y: event.clientY, dragging: false };
	}

	protected onPointerMove(event: PointerEvent): void {
		const press = this.press;

		if (!press) {
			return;
		}

		const distance = Math.hypot(event.clientX - press.x, event.clientY - press.y);

		if (!press.dragging && distance < DESIGNER_DEFAULTS.dragThresholdPx) {
			return;
		}

		press.dragging = true;
		this.drag.move(press.item, press.label, event.clientX, event.clientY);
	}

	protected onPointerUp(event: PointerEvent): void {
		if (this.press?.dragging) {
			this.drag.drop(event.clientX, event.clientY);
			this.suppressClick = true;
		}

		this.press = null;
	}

	protected onPointerCancel(): void {
		this.press = null;
		this.drag.cancel();
	}

	/** Click and keyboard add at the default spot; a finished drag already added the item. */
	protected onClick(item: PaletteItem): void {
		if (this.suppressClick) {
			this.suppressClick = false;

			return;
		}

		if (item.kind === 'field') {
			this.actions.addField(item.field);
		} else {
			this.actions.addElement(item.type);
		}
	}

	protected generate(): void {
		this.generated.set(this.actions.generateFromData());
	}

	protected elementLabel(definition: IElementDefinition): string {
		return this.translation.translate(definition.labelKey);
	}

	private otherTab(): LibraryTab {
		if (this.tab() === 'elements') {
			return 'fields';
		}

		return 'elements';
	}
}
