import { TestBed } from '@angular/core/testing';
import {
	IMAGE_ELEMENT_DEFINITION,
	IPropertyDescriptor,
	PropertyValue,
} from 'document-builder/core';
import { DesignerTestBed } from '../../../testing/model/designer-test-bed.model';
import { TestAssetStore } from '../../../testing/model/test-asset-store.model';
import { TestFile } from '../../../testing/model/test-file.model';
import { PropertyFieldComponent } from './property-field.component';

function descriptor(key: string): IPropertyDescriptor {
	const found = IMAGE_ELEMENT_DEFINITION.schema.descriptor(key);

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
});
