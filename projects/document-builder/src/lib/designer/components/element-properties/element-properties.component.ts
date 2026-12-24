import { Component, computed, inject, input } from '@angular/core';
import {
	COMMON_PROPERTY_DESCRIPTORS,
	DocumentElement,
	IPropertyDescriptor,
	PropertyValue,
	WatermarkElement,
} from 'document-builder/core';
import { TranslatePipe } from '../../../i18n/pipes/translate.pipe';
import { IconButtonComponent } from '../../../shared/components/icon-button/icon-button.component';
import { NumberFieldComponent } from '../../../shared/components/number-field/number-field.component';
import { PROPERTY_GROUPS } from '../../data/property-groups.data';
import { IPropertySection } from '../../interfaces/property-section.interface';
import { IRect } from '../../../shared/interfaces/rect.interface';
import { CommonPatch } from '../../model/common-patch.model';
import { PageGeometry } from '../../../shared/model/page-geometry.model';
import { DesignerActionsService } from '../../services/designer-actions.service';
import { DesignerSelectionService } from '../../services/designer-selection.service';
import { TemplateEditorService } from '../../services/template-editor.service';
import { PropertyFieldComponent } from '../property-field/property-field.component';

/** The properties of the one selected element, in sections. */
@Component({
	selector: 'doc-element-properties',
	imports: [IconButtonComponent, NumberFieldComponent, PropertyFieldComponent, TranslatePipe],
	templateUrl: './element-properties.component.html',
	styleUrl: './element-properties.component.scss',
})
export class ElementPropertiesComponent {
	private readonly editor = inject(TemplateEditorService);
	private readonly selection = inject(DesignerSelectionService);

	protected readonly actions = inject(DesignerActionsService);

	readonly element = input.required<DocumentElement>();

	protected readonly rectKeys: readonly (keyof IRect)[] = ['x', 'y', 'width', 'height'];

	protected readonly isWatermark = computed(() => this.element() instanceof WatermarkElement);

	protected readonly sections = computed<readonly IPropertySection[]>(() => {
		this.editor.revision();
		const element = this.element();
		const descriptors = [
			...element.schema.visible(element.props),
			...this.commonDescriptors(element),
		];

		return PROPERTY_GROUPS.map((group) => ({
			group,
			descriptors: descriptors.filter((descriptor) => descriptor.group === group),
		})).filter((section) => section.descriptors.length > 0 || section.group === 'layout');
	});

	/** Position and size in millimetres. */
	protected readonly rect = computed<IRect>(() => {
		this.editor.revision();

		return this.geometry().toRect(this.element().box);
	});

	protected value(descriptor: IPropertyDescriptor): PropertyValue {
		this.editor.revision();
		const element = this.element();

		if (CommonPatch.KEYS.has(descriptor.key)) {
			return CommonPatch.value(element.common, descriptor.key);
		}

		return element.props[descriptor.key] ?? null;
	}

	protected fieldId(key: string): string {
		return `doc-prop-${this.element().id}-${key}`;
	}

	protected onValue(descriptor: IPropertyDescriptor, value: PropertyValue): void {
		const element = this.element();
		const gesture = `property:${element.id}:${descriptor.key}`;

		if (!CommonPatch.KEYS.has(descriptor.key)) {
			this.actions.updateProps(element, { [descriptor.key]: value }, gesture);

			return;
		}

		const patch = CommonPatch.from(descriptor.key, value);

		if (patch) {
			this.actions.updateCommon(element, patch, gesture);
		}
	}

	protected onRect(key: keyof IRect, value: number | null): void {
		if (value !== null) {
			this.actions.updateRect(
				this.element(),
				{ [key]: value },
				`rect:${this.element().id}:${key}`,
			);
		}
	}

	protected seal(): void {
		this.actions.seal();
	}

	protected close(): void {
		this.selection.clear();
	}

	/** Common rows that apply: required and tab order only for fillable page elements. */
	private commonDescriptors(element: DocumentElement): IPropertyDescriptor[] {
		const watermark = element instanceof WatermarkElement;
		const fillable = element.isFillable() && !watermark;

		return COMMON_PROPERTY_DESCRIPTORS.filter((descriptor) => {
			switch (descriptor.key) {
				case 'required':
				case 'tabOrder':
					return fillable;
				case 'fillerMovable':
					return !watermark;
				default:
					return true;
			}
		});
	}

	private geometry(): PageGeometry {
		const template = this.editor.template();
		const pageId = this.editor.pageOf(this.element().id) ?? this.selection.activePageId();
		const page = template?.findPage(pageId ?? '') ?? template?.pages[0];

		if (!page) {
			return new PageGeometry(210, 297);
		}

		return PageGeometry.of(page);
	}
}
