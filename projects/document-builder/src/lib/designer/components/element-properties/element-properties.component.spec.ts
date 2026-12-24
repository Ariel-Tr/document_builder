import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DocumentElement } from 'document-builder/core';
import { DesignerTestBed } from '../../../testing/model/designer-test-bed.model';
import { PageGeometry } from '../../../shared/model/page-geometry.model';
import { ElementPropertiesComponent } from './element-properties.component';

describe('ElementPropertiesComponent', () => {
	let bed: DesignerTestBed;
	let fixture: ComponentFixture<ElementPropertiesComponent>;
	let host: HTMLElement;

	async function show(type: string): Promise<DocumentElement> {
		bed = await DesignerTestBed.create();
		const element = bed.actions.addElement(type);

		if (!element) {
			throw new Error('Expected an element.');
		}

		bed.editor.seal();
		fixture = await bed.render(ElementPropertiesComponent, { element });
		host = fixture.nativeElement;

		return element;
	}

	function field(key: string, element: DocumentElement): HTMLInputElement {
		const found = host.querySelector<HTMLInputElement>(`#doc-prop-${element.id}-${key}`);

		if (!found) {
			throw new Error(`No "${key}" field.`);
		}

		return found;
	}

	function type(input: HTMLInputElement, text: string): void {
		input.value = text;
		input.dispatchEvent(new Event('input'));
	}

	function button(label: string): HTMLButtonElement | null {
		return host.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`);
	}

	function groups(): string[] {
		return [...host.querySelectorAll('h4')].map((heading) => heading.textContent?.trim() ?? '');
	}

	it('names the element and groups its properties', async () => {
		await show('text');

		expect(host.querySelector('h3')?.textContent).toBe('Text');
		expect(groups()).toEqual(['Content', 'Text', 'Appearance', 'Layout', 'Behaviour']);
	});

	it('edits position and size in millimetres', async () => {
		const element = await show('text');
		const x = field('x', element);

		expect(Number(x.value)).toBeCloseTo(PageGeometry.of(bed.page()).toRect(element.box).x, 1);

		type(x, '50');

		expect(PageGeometry.of(bed.page()).toRect(element.box).x).toBeCloseTo(50, 3);
	});

	it('edits props and common state, one undo step per field', async () => {
		const element = await show('text');
		const text = host.querySelector<HTMLTextAreaElement>(`#doc-prop-${element.id}-text`);

		if (!text) {
			throw new Error('Expected the text field.');
		}

		text.value = 'H';
		text.dispatchEvent(new Event('input'));
		text.value = 'Hi';
		text.dispatchEvent(new Event('input'));
		text.dispatchEvent(new Event('blur'));
		type(field('opacity', element), '40');

		expect(element.props['text']).toBe('Hi');
		expect(element.common.opacity).toBe(0.4);

		bed.editor.undo();
		bed.editor.undo();

		expect(element.props['text']).toBe('');
	});

	it('offers required and tab order only for elements the filler fills', async () => {
		let element = await show('text');
		expect(host.querySelector(`#doc-prop-${element.id}-tabOrder`)).toBeNull();

		TestBed.resetTestingModule();
		element = await show('date');
		expect(host.querySelector(`#doc-prop-${element.id}-tabOrder`)).not.toBeNull();
	});

	it('has no stacking order or movable setting for watermarks', async () => {
		await show('watermark');

		expect(button('Bring forward')).toBeNull();
		expect(host.textContent).not.toContain('Filler can move it');
	});

	it('duplicates, deletes and deselects', async () => {
		await show('ellipse');

		button('Duplicate')?.click();
		expect(bed.template.elements()).toHaveLength(2);

		button('Delete')?.click();
		expect(bed.template.elements()).toHaveLength(1);

		bed.selection.select(bed.template.elements()[0].id);
		button('Deselect')?.click();
		expect(bed.selection.ids()).toEqual([]);
	});
});
