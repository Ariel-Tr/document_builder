import { TestBed } from '@angular/core/testing';
import { ToggleComponent } from './toggle.component';

describe('ToggleComponent', () => {
	async function render(checked: boolean, disabled = false) {
		const fixture = TestBed.createComponent(ToggleComponent);
		const changes: boolean[] = [];

		fixture.componentRef.setInput('checked', checked);
		fixture.componentRef.setInput('disabled', disabled);
		fixture.componentInstance.checkedChange.subscribe((value) => changes.push(value));
		await fixture.whenStable();

		return { host: fixture.nativeElement as HTMLElement, changes };
	}

	it('is a switch that asks to flip on click, from the switch or its label', async () => {
		const { host, changes } = await render(false);
		const switchButton = host.querySelector<HTMLButtonElement>('[role="switch"]');

		expect(switchButton?.getAttribute('aria-checked')).toBe('false');
		expect(switchButton?.getAttribute('aria-labelledby')).toBe(
			host.querySelector('.label')?.id,
		);

		switchButton?.click();
		host.querySelector<HTMLElement>('.label')?.click();

		expect(changes).toEqual([true, true]);
	});

	it('does nothing while disabled', async () => {
		const { host, changes } = await render(true, true);

		host.querySelector<HTMLElement>('.label')?.click();

		expect(changes).toEqual([]);
	});
});
