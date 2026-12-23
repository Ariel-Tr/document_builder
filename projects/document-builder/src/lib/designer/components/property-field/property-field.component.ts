import { Component, computed, inject, input, output, signal } from '@angular/core';
import { IPropertyDescriptor, PropertyValue } from 'document-builder/core';
import { AssetUrlService } from '../../../assets/services/asset-url.service';
import { UploadPolicyService } from '../../../assets/services/upload-policy.service';
import { FileKind } from '../../../assets/types/file-kind.type';
import { ElementCatalogService } from '../../../elements/services/element-catalog.service';
import { TranslatePipe } from '../../../i18n/pipes/translate.pipe';
import { ColorFieldComponent } from '../../../shared/components/color-field/color-field.component';
import { NumberFieldComponent } from '../../../shared/components/number-field/number-field.component';
import { ToggleComponent } from '../../../shared/components/toggle/toggle.component';
import { PROPERTY_UNITS } from '../../data/property-units.data';
import { DesignerSchemaService } from '../../services/designer-schema.service';
import { TemplateEditorService } from '../../services/template-editor.service';

/**
 * One row of the properties panel: the control the descriptor's `editor` names. It
 * emits `valueChange` while editing and `editEnd` when one edit is done, so a whole
 * edit is one undo step.
 */
@Component({
	selector: 'doc-property-field',
	imports: [ColorFieldComponent, NumberFieldComponent, ToggleComponent, TranslatePipe],
	templateUrl: './property-field.component.html',
	styleUrl: './property-field.component.scss',
})
export class PropertyFieldComponent {
	private readonly catalog = inject(ElementCatalogService);
	private readonly schema = inject(DesignerSchemaService);
	private readonly editor = inject(TemplateEditorService);

	protected readonly assets = inject(AssetUrlService);
	protected readonly uploads = inject(UploadPolicyService);
	/** Formats an image property accepts. */
	protected readonly imageKinds: readonly FileKind[] = ['png', 'jpeg', 'webp'];
	protected readonly imageAccept = this.uploads.accept(this.imageKinds);
	protected readonly imageTypes = this.uploads.labels(this.imageKinds);

	readonly descriptor = input.required<IPropertyDescriptor>();
	readonly value = input.required<PropertyValue>();
	/** Element type, to offer only data fields that type can show. */
	readonly elementType = input.required<string>();
	readonly fieldId = input.required<string>();

	readonly valueChange = output<PropertyValue>();
	readonly editEnd = output<void>();

	protected readonly uploading = signal(false);
	protected readonly uploadFailed = signal(false);
	/** Messages for a file the last upload refused. */
	protected readonly rejected = signal<readonly string[]>([]);

	protected readonly unit = computed(() => PROPERTY_UNITS[this.descriptor().key] ?? null);

	/** Opacity is stored from 0 to 1 and edited as a percentage. */
	protected readonly percent = computed(() => this.descriptor().key === 'opacity');

	protected readonly text = computed(() => {
		const value = this.value();

		if (typeof value === 'string') {
			return value;
		}

		return '';
	});

	protected readonly number = computed(() => {
		const value = this.value();

		if (typeof value !== 'number') {
			return null;
		}

		if (this.percent()) {
			return Math.round(value * 100);
		}

		return value;
	});

	/**
	 * The upper limit of a number. A filler upload's size limit can't exceed the host's
	 * upload limit.
	 */
	protected readonly max = computed(() => {
		const descriptor = this.descriptor();

		if (descriptor.key === 'maxSizeKb') {
			return Math.min(descriptor.max ?? this.uploads.maxSizeKb, this.uploads.maxSizeKb);
		}

		return descriptor.max ?? null;
	});

	/** A filler upload limit above the host's: the host's lower limit applies. */
	protected readonly overHostLimit = computed(() => {
		const value = this.value();

		return (
			this.descriptor().key === 'maxSizeKb' &&
			typeof value === 'number' &&
			value > this.uploads.maxSizeKb
		);
	});

	protected readonly checked = computed(() => this.value() === true);

	protected readonly ids = computed<readonly string[]>(() => {
		const value = this.value();

		if (Array.isArray(value)) {
			return value;
		}

		return [];
	});

	protected readonly options = computed(() => {
		const descriptor = this.descriptor();

		return (descriptor.options ?? []).map((option) => ({
			value: option,
			labelKey: `${descriptor.labelKey}.${option}`,
		}));
	});

	protected readonly barcodeFormats = this.catalog.barcodes.list();

	/** Fields this element type can show: images take image URLs, the rest take the others. */
	protected readonly fields = computed(() => {
		const images = this.elementType() === 'image';

		return this.schema.fields().filter((field) => (field.type === 'imageUrl') === images);
	});

	/** A bound path that isn't in the host's schema, kept so it shows in the list. */
	protected readonly unknownPath = computed(() => {
		const path = this.text();

		if (path === '' || this.fields().some((field) => field.path === path)) {
			return null;
		}

		return path;
	});

	protected readonly pages = computed(() =>
		this.editor.pages().map((page, index) => ({ id: page.id, number: index + 1 })),
	);

	protected readonly assetUrl = computed(() => {
		const value = this.value();

		if (typeof value !== 'string') {
			return null;
		}

		return this.assets.url(value);
	});

	protected onText(event: Event): void {
		const target = event.target;

		if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
			this.valueChange.emit(target.value);
		}
	}

	protected onNumber(value: number | null): void {
		if (value !== null && this.percent()) {
			this.valueChange.emit(value / 100);

			return;
		}

		this.valueChange.emit(value);
	}

	/** Selects and toggles are one change each. */
	protected commit(value: PropertyValue): void {
		this.valueChange.emit(value);
		this.editEnd.emit();
	}

	protected onSelect(event: Event): void {
		const target = event.target;

		if (target instanceof HTMLSelectElement) {
			this.commit(target.value);
		}
	}

	protected onPageToggle(pageId: string, event: Event): void {
		const target = event.target;

		if (!(target instanceof HTMLInputElement)) {
			return;
		}

		const others = this.ids().filter((id) => id !== pageId);

		if (target.checked) {
			this.commit([...others, pageId]);
		} else {
			this.commit(others);
		}
	}

	protected async onFile(event: Event): Promise<void> {
		const input = event.target;

		if (!(input instanceof HTMLInputElement) || !input.files?.[0]) {
			return;
		}

		const file = input.files[0];
		input.value = '';
		this.uploading.set(true);
		this.uploadFailed.set(false);
		this.rejected.set([]);

		try {
			const check = await this.uploads.check([file], this.imageKinds);
			const [verified] = check.accepted;

			if (!verified) {
				this.rejected.set(this.uploads.describe(check.rejections, this.imageKinds));

				return;
			}

			const asset = await this.assets.upload(verified.file);
			this.commit(asset.id);
		} catch {
			this.uploadFailed.set(true);
		} finally {
			this.uploading.set(false);
		}
	}
}
