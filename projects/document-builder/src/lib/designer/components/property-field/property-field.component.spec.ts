import { TestBed } from '@angular/core/testing';
import {
	BARCODE_ELEMENT_DEFINITION,
	BOUND_FIELD_ELEMENT_DEFINITION,
	COMMON_PROPERTY_DESCRIPTORS,
	IElementDefinition,
	IFieldDefinition,
	IMAGE_ELEMENT_DEFINITION,
	IPropertyDescriptor,
	PropertyValue,
	TEXT_ELEMENT_DEFINITION,
	WATERMARK_ELEMENT_DEFINITION,
} from 'document-builder/core';
import { DesignerTestBed } from '../../../testing/model/designer-test-bed.model';
import { TestAssetStore } from '../../../testing/model/test-asset-store.model';
import { TestFile } from '../../../testing/model/test-file.model';
import { PropertyFieldComponent } from './property-field.component';

function descriptor(
	key: string,
	definition: IElementDefinition = IMAGE_ELEMENT_DEFINITION,
): IPropertyDescriptor {
	const found =
		definition.schema.descriptor(key) ??
		COMMON_PROPERTY_DESCRIPTORS.find((item) => item.key === key);

	if (!found) {
		throw new Error(`No "${key}" property.`);
	}

	return found;
}

describe('PropertyFieldComponent', () => {
	let assets: TestAssetStore;

	beforeAll(() => {
		URL.createObjectURL = (): string => 'blob:test';
	});

	async function render(key: string, value: PropertyValue, maxSizeMb = 10) {
		assets = new TestAssetStore();
		await DesignerTestBed.create({ config: { assetStore: assets, uploads: { maxSizeMb } } });

		const fixture = TestBed.createComponent(PropertyFieldComponent);
		const values: PropertyValue[] = [];

		fixture.componentRef.setInput('descriptor', descriptor(key));
		fixture.componentRef.setInput('value', value);
		fixture.componentRef.setInput('elementType', 'image');
		fixture.componentRef.setInput('fieldId', 'field');
		fixture.componentInstance.valueChange.subscribe((next) => values.push(next));
		await fixture.whenStable();

		return { fixture, host: fixture.nativeElement as HTMLElement, values };
	}

	async function choose(host: HTMLElement, file: File): Promise<void> {
		const input = host.querySelector<HTMLInputElement>('input[type="file"]');

		if (!input) {
			throw new Error('Expected a file input.');
		}

		Object.defineProperty(input, 'files', { value: [file], configurable: true });
		input.dispatchEvent(new Event('change'));
		await new Promise((resolve) => setTimeout(resolve));
	}

	it('uploads an accepted image and sets its asset', async () => {
		const { fixture, host, values } = await render('assetId', null);

		await choose(host, TestFile.of('png', 'logo.png', 'image/png'));
		await fixture.whenStable();

		expect(assets.uploads.map((upload) => upload.name)).toEqual(['logo.png']);
		expect(values).toEqual([assets.uploads[0].id]);
	});

	it('refuses a file that is not an image, or too large, and says why', async () => {
		const { fixture, host, values } = await render('assetId', null, 1);

		await choose(host, TestFile.of('pdf', 'logo.png', 'image/png'));
		await fixture.whenStable();

		expect(host.textContent).toContain('Not a PNG, JPG or WebP file: logo.png.');

		await choose(host, TestFile.of('png', 'big.png', 'image/png', 1024 * 1024 + 1));
		await fixture.whenStable();

		expect(host.textContent).toContain('Larger than 1 MB: big.png.');
		expect(host.textContent).not.toContain('logo.png');
		expect(assets.uploads).toEqual([]);
		expect(values).toEqual([]);
	});

	it('names the accepted formats and the size limit', async () => {
		const { host } = await render('assetId', null, 4);

		expect(host.textContent).toContain('PNG, JPG or WebP, up to 4 MB.');
		expect(host.querySelector('input[type="file"]')?.getAttribute('accept')).toContain(
			'image/webp',
		);
	});

	it("caps the filler's upload limit at the host's limit", async () => {
		const { host } = await render('maxSizeKb', 5120, 2);
		const input = host.querySelector<HTMLInputElement>('input[type="number"]');

		expect(input?.max).toBe('2048');
		expect(host.textContent).toContain('This app limits uploads to 2 MB');
	});

	it("keeps a filler's upload limit below the host's without a note", async () => {
		const { host } = await render('maxSizeKb', 1024, 2);

		expect(host.textContent).not.toContain('limits uploads');
	});

	describe('editors', () => {
		const FIELDS: readonly IFieldDefinition[] = [
			{ path: 'client.name', label: 'Name', type: 'text' },
			{ path: 'logo', label: 'Logo', type: 'imageUrl' },
		];

		async function edit(
			definition: IElementDefinition,
			key: string,
			value: PropertyValue,
			setup: (bed: DesignerTestBed) => void = () => undefined,
		) {
			const bed = await DesignerTestBed.create({ fields: FIELDS });
			setup(bed);
			const fixture = await bed.render(PropertyFieldComponent, {
				descriptor: descriptor(key, definition),
				value,
				elementType: definition.type,
				fieldId: 'field',
			});
			const values: PropertyValue[] = [];
			const ends: number[] = [];

			fixture.componentInstance.valueChange.subscribe((next) => values.push(next));
			fixture.componentInstance.editEnd.subscribe(() => ends.push(values.length));

			return { bed, host: fixture.nativeElement as HTMLElement, values, ends };
		}

		function control<T extends Element>(host: HTMLElement, selector: string): T {
			const found = host.querySelector<T>(selector);

			if (!found) {
				throw new Error(`Nothing matches "${selector}".`);
			}

			return found;
		}

		function optionTexts(host: HTMLElement): string[] {
			return [...host.querySelectorAll('option')].map(
				(option) => option.textContent?.trim() ?? '',
			);
		}

		it('edits short text as it is typed and ends the edit on blur', async () => {
			const { host, values, ends } = await edit(BOUND_FIELD_ELEMENT_DEFINITION, 'prefix', '');
			const input = control<HTMLInputElement>(host, 'input#field');

			input.value = 'Total: ';
			input.dispatchEvent(new Event('input'));
			input.dispatchEvent(new Event('blur'));

			expect(control<HTMLLabelElement>(host, 'label').htmlFor).toBe('field');
			expect(values).toEqual(['Total: ']);
			expect(ends).toEqual([1]);
		});

		it('edits long text in a text area', async () => {
			const { host } = await edit(TEXT_ELEMENT_DEFINITION, 'text', 'Hello');

			expect(control<HTMLTextAreaElement>(host, 'textarea#field').value).toBe('Hello');
		});

		it('edits opacity as a percentage', async () => {
			const { host, values } = await edit(TEXT_ELEMENT_DEFINITION, 'opacity', 0.5);
			const input = control<HTMLInputElement>(host, 'input#field');

			expect(input.value).toBe('50');

			input.value = '20';
			input.dispatchEvent(new Event('input'));

			expect(values).toEqual([0.2]);
		});

		it('commits a choice from a list in one step', async () => {
			const { host, values, ends } = await edit(
				TEXT_ELEMENT_DEFINITION,
				'fontFamily',
				'sans',
			);
			const select = control<HTMLSelectElement>(host, 'select#field');

			expect(select.value).toBe('sans');
			expect(optionTexts(host)).toContain('Serif');

			select.value = 'serif';
			select.dispatchEvent(new Event('change'));

			expect(values).toEqual(['serif']);
			expect(ends).toEqual([1]);
		});

		it('commits a switch in one step', async () => {
			const { host, values, ends } = await edit(TEXT_ELEMENT_DEFINITION, 'italic', false);

			control<HTMLButtonElement>(host, '[role="switch"]').click();

			expect(values).toEqual([true]);
			expect(ends).toEqual([1]);
		});

		it('edits colours', async () => {
			const { host, values } = await edit(TEXT_ELEMENT_DEFINITION, 'borderColor', '#000000');
			const hex = control<HTMLInputElement>(host, 'input.hex');

			hex.value = '#ff0000';
			hex.dispatchEvent(new Event('change'));

			expect(values).toEqual(['#ff0000']);
		});

		it('offers the data fields the element can show, and keeps a path not in the data', async () => {
			const text = await edit(BOUND_FIELD_ELEMENT_DEFINITION, 'path', 'old.path');

			expect(optionTexts(text.host)).toEqual([
				'Not linked',
				'Name (client.name)',
				'old.path (not in the data)',
			]);

			TestBed.resetTestingModule();
			const image = await edit(IMAGE_ELEMENT_DEFINITION, 'path', '');

			expect(optionTexts(image.host)).toEqual(['Not linked', 'Logo (logo)']);
		});

		it('offers every barcode format', async () => {
			const { host } = await edit(BARCODE_ELEMENT_DEFINITION, 'format', 'qr');

			expect(optionTexts(host)).toEqual(expect.arrayContaining(['QR code', 'Code 128']));
		});

		it('picks pages with check boxes', async () => {
			const { bed, host, values } = await edit(
				WATERMARK_ELEMENT_DEFINITION,
				'pageIds',
				[],
				(b) => b.actions.addPage(),
			);
			const boxes = [...host.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')];

			expect(host.textContent).toContain('Page 2');

			boxes[1].checked = true;
			boxes[1].dispatchEvent(new Event('change'));

			expect(values).toEqual([[bed.page(1).id]]);
		});
	});
});
