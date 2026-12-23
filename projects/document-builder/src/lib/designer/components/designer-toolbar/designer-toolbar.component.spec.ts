import { ComponentFixture } from '@angular/core/testing';
import { DesignerTestBed } from '../../../testing/model/designer-test-bed.model';
import { DesignerToolbarComponent } from './designer-toolbar.component';

describe('DesignerToolbarComponent', () => {
	let bed: DesignerTestBed;
	let fixture: ComponentFixture<DesignerToolbarComponent>;
	let host: HTMLElement;

	beforeEach(async () => {
		bed = await DesignerTestBed.create();
		fixture = await bed.render(DesignerToolbarComponent);
		host = fixture.nativeElement;
	});

	function button(label: string): HTMLButtonElement {
		const found = [...host.querySelectorAll<HTMLButtonElement>('button')].find(
			(item) =>
				item.getAttribute('aria-label')?.split(':')[0] === label ||
				item.textContent?.trim() === label,
		);

		if (!found) {
			throw new Error(`No "${label}" button.`);
		}

		return found;
	}

	async function changed(): Promise<void> {
		await fixture.whenStable();
	}

	it('shows the template name, or Untitled, and whether there are unsaved changes', async () => {
		expect(host.querySelector('.title')?.textContent).toBe('Untitled template');
		expect(host.querySelector('.unsaved')).toBeNull();

		bed.actions.updateTemplate({ name: 'Invoice' });
		await changed();

		expect(host.querySelector('.title')?.textContent).toBe('Invoice');
		expect(host.querySelector('.unsaved')?.textContent).toBe('Unsaved changes');
	});

	it('undoes and redoes, naming the change', async () => {
		expect(button('Undo').disabled).toBe(true);

		bed.actions.addElement('text');
		await changed();

		expect(button('Undo').getAttribute('aria-label')).toBe('Undo: Add element');

		button('Undo').click();
		await changed();

		expect(bed.template.elements()).toHaveLength(0);
		expect(button('Redo').getAttribute('aria-label')).toBe('Redo: Add element');

		button('Redo').click();

		expect(bed.template.elements()).toHaveLength(1);
	});

	it('zooms with the buttons and the zoom list', async () => {
		bed.viewport.zoom.set(100);
		button('Zoom in').click();
		expect(bed.viewport.zoom()).toBe(125);

		button('Zoom out').click();
		expect(bed.viewport.zoom()).toBe(100);

		const select = host.querySelector<HTMLSelectElement>('select.zoom');

		if (!select) {
			throw new Error('Expected the zoom list.');
		}

		select.value = 'fit-page';
		select.dispatchEvent(new Event('change'));
		expect(bed.viewport.zoom()).toBe('fit-page');

		select.value = '75';
		select.dispatchEvent(new Event('change'));
		expect(bed.viewport.zoom()).toBe(75);
	});

	it('toggles snapping and the tab order, showing whether each is on', async () => {
		button('Snap to grid').click();
		button('Show tab order').click();
		await changed();

		expect(bed.viewport.snap()).toBe(true);
		expect(bed.viewport.showTabOrder()).toBe(true);
		expect(button('Snap to grid').getAttribute('aria-pressed')).toBe('true');
	});

	it('asks to save, and to show versions once there are some', async () => {
		const events: string[] = [];
		fixture.componentInstance.save.subscribe(() => events.push('save'));
		fixture.componentInstance.openVersions.subscribe(() => events.push('versions'));

		expect(button('Saved versions').disabled).toBe(true);

		button('Save').click();
		await bed.editor.save();
		await changed();
		button('Saved versions').click();

		expect(events).toEqual(['save', 'versions']);
	});

	it('opens and closes the side panels', async () => {
		const events: string[] = [];
		fixture.componentInstance.toggleLeft.subscribe(() => events.push('left'));
		fixture.componentInstance.toggleRight.subscribe(() => events.push('right'));
		fixture.componentRef.setInput('leftOpen', true);
		await changed();

		button('Elements and data fields').click();
		button('Properties').click();

		expect(events).toEqual(['left', 'right']);
		expect(button('Elements and data fields').getAttribute('aria-pressed')).toBe('true');
		expect(button('Properties').getAttribute('aria-pressed')).toBe('false');
	});
});
