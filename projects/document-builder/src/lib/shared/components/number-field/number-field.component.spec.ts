import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NumberFieldComponent } from './number-field.component';

describe('NumberFieldComponent', () => {
	let fixture: ComponentFixture<NumberFieldComponent>;
	let box: HTMLInputElement;
	let values: (number | null)[];
	let ends: number;

	async function render(inputs: Readonly<Record<string, unknown>>): Promise<void> {
		fixture = TestBed.createComponent(NumberFieldComponent);
		values = [];
		ends = 0;

		for (const [name, value] of Object.entries(inputs)) {
			fixture.componentRef.setInput(name, value);
		}

		fixture.componentInstance.valueChange.subscribe((value) => values.push(value));
		fixture.componentInstance.editEnd.subscribe(() => ends++);
		await fixture.whenStable();

		const found = (fixture.nativeElement as HTMLElement).querySelector('input');

		if (!found) {
			throw new Error('Expected the input.');
		}

		box = found;
	}

	function type(text: string): void {
		box.value = text;
		box.dispatchEvent(new Event('input'));
	}

	it('shows the value with at most two decimals', async () => {
		await render({ value: 1.23456 });

		expect(box.value).toBe('1.23');
	});

	it('sends typed numbers, kept within the limits', async () => {
		await render({ value: 5, min: 0, max: 10 });

		type('7');
		type('25');
		type('-3');

		expect(values).toEqual([7, 10, 0]);
	});

	it('sends null for an empty box only when allowed', async () => {
		await render({ value: 5 });
		type('');

		await render({ value: 5, nullable: true });
		type('');

		expect(values).toEqual([null]);
	});

	it('restores the value and ends the edit on blur or Enter', async () => {
		await render({ value: 5 });

		type('');
		box.dispatchEvent(new Event('blur'));

		expect(box.value).toBe('5');

		box.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));

		expect(ends).toBe(2);
	});

	it('takes new outside values without overwriting what is being typed', async () => {
		await render({ value: 4 });
		box.focus();
		type('5.0');
		fixture.componentRef.setInput('value', 5);
		await fixture.whenStable();

		expect(box.value).toBe('5.0');

		box.blur();
		fixture.componentRef.setInput('value', 8);
		await fixture.whenStable();

		expect(box.value).toBe('8');
	});
});
