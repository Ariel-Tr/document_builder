import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideDocumentBuilder } from '../../../config/provide-document-builder';
import { ColorFieldComponent } from './color-field.component';

describe('ColorFieldComponent', () => {
	let fixture: ComponentFixture<ColorFieldComponent>;
	let host: HTMLElement;
	let values: (string | null)[];

	async function render(value: string | null, nullable = false): Promise<void> {
		TestBed.configureTestingModule({ providers: [provideDocumentBuilder()] });
		fixture = TestBed.createComponent(ColorFieldComponent);
		values = [];
		fixture.componentRef.setInput('value', value);
		fixture.componentRef.setInput('label', 'Colour');
		fixture.componentRef.setInput('nullable', nullable);
		fixture.componentInstance.valueChange.subscribe((next) => values.push(next));
		await fixture.whenStable();
		host = fixture.nativeElement;
	}

	function input(selector: string): HTMLInputElement {
		const found = host.querySelector<HTMLInputElement>(selector);

		if (!found) {
			throw new Error(`Nothing matches "${selector}".`);
		}

		return found;
	}

	it('shows short and transparent colours on the swatch as #rrggbb', async () => {
		await render('#f0a8');

		expect(input('.swatch').value).toBe('#ff00aa');
		expect(input('.hex').value).toBe('#f0a8');
	});

	it('sends the picked colour in lower case', async () => {
		await render('#000000');
		const swatch = input('.swatch');

		swatch.value = '#AABBCC';
		swatch.dispatchEvent(new Event('input'));

		expect(values).toEqual(['#aabbcc']);
	});

	it('takes a typed hex colour with or without #, and puts back anything else', async () => {
		await render('#000000');
		const hex = input('.hex');

		hex.value = 'FF8800';
		hex.dispatchEvent(new Event('change'));
		hex.value = 'orange';
		hex.dispatchEvent(new Event('change'));

		expect(values).toEqual(['#ff8800']);
		expect(hex.value).toBe('#000000');
	});

	it('can clear the colour when that is allowed', async () => {
		await render('#000000');
		expect(host.querySelector('button')).toBeNull();

		TestBed.resetTestingModule();
		await render('#000000', true);
		host.querySelector('button')?.click();

		expect(values).toEqual([null]);
	});
});
