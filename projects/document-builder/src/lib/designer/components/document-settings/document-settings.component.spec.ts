import { ComponentFixture } from '@angular/core/testing';
import { DesignerTestBed } from '../../../testing/model/designer-test-bed.model';
import { DocumentSettingsComponent } from './document-settings.component';

describe('DocumentSettingsComponent', () => {
	let bed: DesignerTestBed;
	let fixture: ComponentFixture<DocumentSettingsComponent>;
	let host: HTMLElement;

	async function render(pageLimit?: number): Promise<void> {
		bed = await DesignerTestBed.create({ config: { pageLimit } });
		fixture = await bed.render(DocumentSettingsComponent);
		host = fixture.nativeElement;
	}

	function control<T extends HTMLElement>(id: string): T {
		const found = host.querySelector<T>(`#${id}`);

		if (!found) {
			throw new Error(`No #${id}.`);
		}

		return found;
	}

	function change(element: HTMLInputElement | HTMLSelectElement, value: string): void {
		element.value = value;
		element.dispatchEvent(new Event('change'));
	}

	async function changed(): Promise<void> {
		await fixture.whenStable();
	}

	it('renames the template', async () => {
		await render();

		change(control<HTMLInputElement>('doc-template-name'), 'Invoice');

		expect(bed.template.name).toBe('Invoice');
	});

	it('saves the page limit once typing ends, as one step', async () => {
		await render();
		const limit = control<HTMLInputElement>('doc-template-limit');

		limit.value = '3';
		limit.dispatchEvent(new Event('input'));
		expect(bed.template.pageLimit).toBeNull();

		limit.dispatchEvent(new Event('blur'));
		expect(bed.template.pageLimit).toBe(3);
		expect(bed.editor.undoLabelKey()).toBe('command.updateTemplate');
		expect(host.textContent).toContain('Leave empty for no limit.');
	});

	it("names the host's page limit", async () => {
		await render(4);

		expect(host.textContent).toContain('At most 4 pages.');
		expect(control<HTMLInputElement>('doc-template-limit').max).toBe('4');
	});

	it('changes the size and orientation of the active page', async () => {
		await render();
		bed.actions.addPage();
		await changed();

		change(control<HTMLSelectElement>('doc-page-format'), 'letter');
		change(control<HTMLSelectElement>('doc-page-orientation'), 'landscape');

		expect(host.textContent).toContain('Page 2');
		expect(bed.page(1)).toMatchObject({ format: 'letter', orientation: 'landscape' });
		expect(bed.page(0)).toMatchObject({ format: 'a4', orientation: 'portrait' });
	});

	it('locks the size of an imported page until its image is removed', async () => {
		await render();
		bed.actions.updatePage(bed.page().id, {
			format: 'custom',
			customSize: { widthMm: 100, heightMm: 150 },
			backgroundAssetId: 'asset-1',
		});
		await changed();

		expect(control<HTMLSelectElement>('doc-page-format').disabled).toBe(true);
		expect(host.querySelector('#doc-page-orientation')).toBeNull();
		expect(host.textContent).toContain('Custom (imported)');

		[...host.querySelectorAll('button')]
			.find((button) => button.textContent?.includes('Remove the imported image'))
			?.click();
		await changed();

		expect(bed.page().backgroundAssetId).toBeNull();
		expect(control<HTMLSelectElement>('doc-page-format').disabled).toBe(false);
	});

	it('lists watermarks by label, text or kind, and selects one on click', async () => {
		await render();
		expect(host.textContent).toContain('No watermarks yet.');

		const add = host.querySelector<HTMLButtonElement>('button.add');
		add?.click();
		add?.click();
		add?.click();
		const [labelled, texted] = bed.template.watermarks;
		bed.actions.updateCommon(labelled, { label: 'Draft stamp' });
		bed.actions.updateProps(texted, { text: 'COPY' });
		await changed();
		const items = [...host.querySelectorAll<HTMLButtonElement>('button.item')];

		expect(items.map((item) => item.textContent?.trim())).toEqual([
			'Draft stamp',
			'COPY',
			'Text',
		]);

		bed.selection.clear();
		items[1].click();

		expect(bed.selection.ids()).toEqual([texted.id]);
	});

	it('shows the saved version', async () => {
		await render();
		await bed.editor.save();
		await changed();

		expect(host.textContent).toContain('Saved as version 1.');
	});
});
