import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideDocumentBuilder } from '../../../config/provide-document-builder';
import { IconButtonComponent } from './icon-button.component';

@Component({
	imports: [IconButtonComponent],
	template: `<button
		doc-icon-button
		icon="docClose"
		label="Close"
		tooltip="end"
		[pressed]="pressed()"
	></button>`,
})
class IconButtonHostComponent {
	readonly pressed = signal<boolean | null>(null);
}

describe('IconButtonComponent', () => {
	it('names the button for screen readers and tooltips, and shows a toggle state', async () => {
		TestBed.configureTestingModule({ providers: [provideDocumentBuilder()] });
		const fixture = TestBed.createComponent(IconButtonHostComponent);
		await fixture.whenStable();
		const button = (fixture.nativeElement as HTMLElement).querySelector('button');

		expect(button?.getAttribute('type')).toBe('button');
		expect(button?.getAttribute('aria-label')).toBe('Close');
		expect(button?.getAttribute('data-tooltip')).toBe('Close');
		expect(button?.classList).toContain('tooltip-end');
		expect(button?.hasAttribute('aria-pressed')).toBe(false);

		fixture.componentInstance.pressed.set(true);
		await fixture.whenStable();

		expect(button?.getAttribute('aria-pressed')).toBe('true');
	});
});
