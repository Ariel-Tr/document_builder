import { ComponentFixture, TestBed } from '@angular/core/testing';
import { IDocumentBuilderConfig } from '../../../config/interfaces/document-builder-config.interface';
import { DocumentExportService } from '../../../export/services/document-export.service';
import { FillerTestBed } from '../../../testing/model/filler-test-bed.model';
import { FillerToolbarComponent } from './filler-toolbar.component';

describe('FillerToolbarComponent', () => {
	let bed: FillerTestBed;
	let fixture: ComponentFixture<FillerToolbarComponent>;
	let host: HTMLElement;

	async function render(
		options: { required?: number; name?: string; documents?: boolean; pdf?: boolean } = {},
	): Promise<void> {
		const config: IDocumentBuilderConfig = {};

		if (options.documents === false) {
			Object.assign(config, { documentStore: undefined });
		}

		if (options.pdf) {
			Object.assign(config, { pdfRenderer: { render: async () => new Blob(['%PDF']) } });
		}

		bed = FillerTestBed.create({ config });
		await bed.saveTemplate(
			Array.from({ length: options.required ?? 0 }, (_, index) =>
				bed.element('date', {
					id: `date-${index}`,
					required: true,
					props: { source: 'filler' },
				}),
			),
			{ name: options.name ?? 'Lease' },
		);
		await bed.open();
		fixture = await bed.render(FillerToolbarComponent);
		host = fixture.nativeElement;
	}

	function button(text: string): HTMLButtonElement {
		const found = [...host.querySelectorAll('button')].find((item) =>
			item.textContent?.includes(text),
		);

		if (!found) {
			throw new Error(`Expected a "${text}" button.`);
		}

		return found;
	}

	function fill(count: number): void {
		for (let index = 0; index < count; index++) {
			bed.session.setInput(bed.find(`date-${index}`), { kind: 'date', value: '2026-12-23' });
		}
	}

	it('names the template', async () => {
		await render();

		expect(host.querySelector('h2')?.textContent).toBe('Lease');
	});

	it('says when the template has no name', async () => {
		await render({ name: '  ' });

		expect(host.querySelector('h2')?.textContent).toBe('Untitled template');
	});

	it('counts the required fields left and moves to the next one', async () => {
		await render({ required: 2 });
		const next = vi.fn();

		fixture.componentInstance.nextRequired.subscribe(next);
		button('2 required fields left').click();

		expect(next).toHaveBeenCalled();

		fill(1);
		await fixture.whenStable();

		expect(button('1 required field left')).toBeTruthy();
	});

	it('enables Complete once nothing is left', async () => {
		await render({ required: 1 });
		const complete = vi.fn();

		fixture.componentInstance.complete.subscribe(complete);

		expect(button('Complete').disabled).toBe(true);

		fill(1);
		await fixture.whenStable();
		button('Complete').click();

		expect(host.textContent).not.toContain('required field');
		expect(complete).toHaveBeenCalled();
	});

	it('shows the save status, with Retry after a failed save', async () => {
		await render({ required: 1 });
		const save = vi.spyOn(bed.documents, 'save').mockRejectedValueOnce(new Error('offline'));

		fill(1);
		await bed.session.save();
		await fixture.whenStable();

		expect(host.querySelector('[role="status"]')?.textContent).toContain("Couldn't save");

		button('Try again').click();
		await vi.waitFor(() => expect(bed.session.saveStatus()).toBe('saved'));
		await fixture.whenStable();

		expect(save).toHaveBeenCalledTimes(2);
		expect(host.querySelector('[role="status"]')?.textContent).toContain('Saved');
	});

	it('saves a draft at once', async () => {
		await render({ required: 1 });
		fill(1);

		button('Save draft').click();

		await vi.waitFor(() => expect(bed.session.hasUnsavedChanges()).toBe(false));
	});

	it('has no Save draft button without a document store', async () => {
		await render({ documents: false });

		expect(host.textContent).not.toContain('Save draft');
	});

	it('shows when a completed document was completed, and nothing to do', async () => {
		await render();
		await bed.session.complete();
		await fixture.whenStable();

		expect(host.textContent).toContain('Completed');
		expect(host.textContent).not.toContain('Save draft');
		expect(host.querySelectorAll('.end')).toHaveLength(0);

		fixture.componentInstance.focusCompleted();

		expect(document.activeElement?.textContent).toContain('Completed');
	});

	it('offers Download PDF once completed, when the host renders PDFs', async () => {
		await render({ pdf: true });
		const download = vi.fn();

		fixture.componentInstance.download.subscribe(download);

		expect(host.textContent).not.toContain('Download PDF');

		await bed.session.complete();
		await fixture.whenStable();
		button('Download PDF').click();

		expect(download).toHaveBeenCalled();
	});

	it('has no Download PDF without a PDF renderer', async () => {
		await render();
		await bed.session.complete();
		await fixture.whenStable();

		expect(host.textContent).not.toContain('Download PDF');
	});

	it('says the PDF is being prepared, and keeps the button focusable', async () => {
		await render({ pdf: true });
		await bed.session.complete();
		await fixture.whenStable();
		vi.spyOn(TestBed.inject(DocumentExportService), 'loading').mockReturnValue(true);
		const busyToolbar: HTMLElement = (await bed.render(FillerToolbarComponent)).nativeElement;
		const busy = [...busyToolbar.querySelectorAll('button')].find((item) =>
			item.textContent?.includes('Preparing PDF'),
		);

		expect(busy?.getAttribute('aria-disabled')).toBe('true');
		expect(busy?.disabled).toBe(false);
	});

	it('zooms, and shows a pinched zoom between the levels', async () => {
		await render();
		const select = host.querySelector('select');

		if (!select) {
			throw new Error('Expected the zoom select.');
		}

		select.value = '150';
		select.dispatchEvent(new Event('change'));
		expect(bed.viewport.zoom()).toBe(150);

		select.value = 'fit-page';
		select.dispatchEvent(new Event('change'));
		expect(bed.viewport.zoom()).toBe('fit-page');

		bed.viewport.setPercent(137);
		await fixture.whenStable();
		expect(select.selectedOptions[0]?.textContent?.trim()).toBe('137%');
	});
});
