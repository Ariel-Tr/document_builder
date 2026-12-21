import { ComponentFixture, TestBed } from '@angular/core/testing';
import { IFieldDefinition } from 'document-builder/core';
import { ElementCatalogService } from '../../../elements/services/element-catalog.service';
import { BrowserStubs } from '../../../testing/model/browser-stubs.model';
import { DesignerTestBed } from '../../../testing/model/designer-test-bed.model';
import { DesignerLibraryComponent } from './designer-library.component';

const FIELDS: readonly IFieldDefinition[] = [
	{ path: 'client.name', label: 'Client name', type: 'text' },
	{ path: 'invoice.date', label: 'Invoice date', type: 'date' },
];

describe('DesignerLibraryComponent', () => {
	let bed: DesignerTestBed;
	let fixture: ComponentFixture<DesignerLibraryComponent>;

	beforeAll(() => {
		BrowserStubs.install();
	});

	async function render(fields: readonly IFieldDefinition[] = FIELDS): Promise<HTMLElement> {
		bed = await DesignerTestBed.create({ fields });
		fixture = await bed.render(DesignerLibraryComponent);

		return fixture.nativeElement;
	}

	function items(host: HTMLElement): HTMLButtonElement[] {
		return [...host.querySelectorAll<HTMLButtonElement>('button.item')];
	}

	function item(host: HTMLElement, text: string): HTMLButtonElement {
		const found = items(host).find((button) => button.textContent?.includes(text));

		if (!found) {
			throw new Error(`No "${text}" item.`);
		}

		return found;
	}

	function tab(host: HTMLElement, id: 'elements' | 'fields'): HTMLButtonElement {
		const found = host.querySelector<HTMLButtonElement>(`#doc-library-tab-${id}`);

		if (!found) {
			throw new Error(`No ${id} tab.`);
		}

		return found;
	}

	async function showFields(host: HTMLElement): Promise<void> {
		tab(host, 'fields').click();
		await fixture.whenStable();
	}

	it('lists every element type', async () => {
		const host = await render();

		expect(items(host)).toHaveLength(
			TestBed.inject(ElementCatalogService).definitions().length,
		);
	});

	it('adds an element on click', async () => {
		const host = await render();

		item(host, 'Rectangle').click();

		expect(bed.template.elements().map((element) => element.type)).toEqual(['rectangle']);
	});

	it('adds nothing on the click that ends a drag', async () => {
		const host = await render();
		const button = item(host, 'Rectangle');

		button.dispatchEvent(
			new PointerEvent('pointerdown', { button: 0, buttons: 1, clientX: 10, clientY: 10 }),
		);
		document.dispatchEvent(
			new PointerEvent('pointermove', { buttons: 1, clientX: 80, clientY: 80 }),
		);
		document.dispatchEvent(new PointerEvent('pointerup', { clientX: 80, clientY: 80 }));
		button.click();

		expect(bed.template.elements()).toHaveLength(0);
	});

	it('moves between tabs with the arrow keys, keeping one tab in the tab order', async () => {
		const host = await render();

		tab(host, 'elements').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
		await fixture.whenStable();

		expect(tab(host, 'fields').getAttribute('aria-selected')).toBe('true');
		expect(tab(host, 'fields').tabIndex).toBe(0);
		expect(tab(host, 'elements').tabIndex).toBe(-1);
		expect(document.activeElement).toBe(tab(host, 'fields'));
		expect(host.querySelector('#doc-library-fields')).not.toBeNull();
	});

	it('adds a data field on click and marks it as placed', async () => {
		const host = await render();
		await showFields(host);

		item(host, 'Client name').click();
		await fixture.whenStable();

		expect(bed.template.boundPaths()).toEqual(['client.name']);
		expect(item(host, 'Client name').textContent).toContain('On template');
		expect(item(host, 'Invoice date').textContent).not.toContain('On template');
	});

	it('generates the template from the data fields and says what it added', async () => {
		const host = await render();
		await showFields(host);

		host.querySelector<HTMLButtonElement>('button.generate')?.click();
		await fixture.whenStable();

		expect(host.textContent).toContain('Fields added: 2.');

		host.querySelector<HTMLButtonElement>('button.generate')?.click();
		await fixture.whenStable();

		expect(host.textContent).toContain('Every data field is already on the template.');
	});

	it('says when there are no data fields, or they are not a valid schema', async () => {
		let host = await render([]);
		await showFields(host);

		expect(host.textContent).toContain('No data fields are available.');

		TestBed.resetTestingModule();
		host = await render([FIELDS[0], { ...FIELDS[0], label: 'Again' }]);
		await showFields(host);

		expect(host.querySelector('[role="alert"]')?.textContent).toContain(
			"The data fields couldn't be read.",
		);
	});
});
