import { ComponentFixture } from '@angular/core/testing';
import { DesignerTestBed } from '../../../testing/model/designer-test-bed.model';
import { PropertiesPanelComponent } from './properties-panel.component';

describe('PropertiesPanelComponent', () => {
	let bed: DesignerTestBed;
	let fixture: ComponentFixture<PropertiesPanelComponent>;
	let host: HTMLElement;

	beforeEach(async () => {
		bed = await DesignerTestBed.create();
		fixture = await bed.render(PropertiesPanelComponent);
		host = fixture.nativeElement;
	});

	it('shows the document settings when nothing is selected', () => {
		expect(host.querySelector('doc-document-settings')).not.toBeNull();
	});

	it("shows one selected element's properties", async () => {
		bed.actions.addElement('text');
		await fixture.whenStable();

		expect(host.querySelector('doc-element-properties')).not.toBeNull();
	});

	it('acts on several selected elements together', async () => {
		const ids = ['text', 'ellipse'].map((type) => bed.actions.addElement(type)?.id ?? '');
		bed.selection.set(ids);
		await fixture.whenStable();

		expect(host.querySelector('h3')?.textContent?.trim()).toBe('2 elements selected');

		host.querySelector<HTMLButtonElement>('button[aria-label="Delete"]')?.click();

		expect(bed.template.elements()).toHaveLength(0);
	});
});
