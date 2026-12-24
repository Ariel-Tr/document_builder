import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
	DocumentPage,
	DocumentTemplate,
	FilledDocument,
	IDocumentSummary,
	IPdfRenderer,
	MemoryDocumentStore,
	MemoryTemplateStore,
} from 'document-builder/core';
import { provideDocumentBuilder } from '../../../config/provide-document-builder';
import { ElementCatalogService } from '../../../elements/services/element-catalog.service';
import { BrowserStubs } from '../../../testing/model/browser-stubs.model';
import { TestAssetStore } from '../../../testing/model/test-asset-store.model';
import { FillerComponent } from './filler.component';

describe('FillerComponent', () => {
	let templates: MemoryTemplateStore;
	let documents: MemoryDocumentStore;
	let fixture: ComponentFixture<FillerComponent>;
	let host: HTMLElement;
	let completed: FilledDocument[];
	let saved: IDocumentSummary[];

	beforeAll(() => {
		BrowserStubs.install();
	});

	async function render(
		inputs: Readonly<Record<string, unknown>> = { templateId: 'tpl' },
		options: { templateStore?: boolean; pdfRenderer?: IPdfRenderer } = {},
	): Promise<void> {
		templates = new MemoryTemplateStore();
		documents = new MemoryDocumentStore();
		let templateStore: MemoryTemplateStore | undefined = templates;

		if (options.templateStore === false) {
			templateStore = undefined;
		}

		TestBed.configureTestingModule({
			providers: [
				provideDocumentBuilder({
					templateStore,
					documentStore: documents,
					assetStore: new TestAssetStore(),
					pdfRenderer: options.pdfRenderer,
				}),
			],
		});
		await saveTemplate();
		fixture = TestBed.createComponent(FillerComponent);
		completed = [];
		saved = [];
		fixture.componentInstance.completed.subscribe((document) => completed.push(document));
		fixture.componentInstance.draftSaved.subscribe((summary) => saved.push(summary));

		for (const [name, value] of Object.entries(inputs)) {
			fixture.componentRef.setInput(name, value);
		}

		host = fixture.nativeElement;
		await settle();
	}

	async function saveTemplate(): Promise<void> {
		const catalog = TestBed.inject(ElementCatalogService);
		const registry = catalog.registry;
		const template = new DocumentTemplate({
			id: 'tpl',
			name: 'Lease',
			pages: [
				new DocumentPage({
					id: 'p-1',
					elements: [
						registry.create('date', {
							id: 'first',
							required: true,
							box: { x: 10, y: 10, width: 20, height: 5 },
							props: { source: 'filler' },
						}),
						registry.create('date', {
							id: 'second',
							required: true,
							box: { x: 10, y: 40, width: 20, height: 5 },
							props: { source: 'filler' },
						}),
						registry.create('boundField', {
							id: 'name',
							box: { x: 10, y: 70, width: 40, height: 5 },
							props: { path: 'name', editable: true },
						}),
					],
				}),
			],
		});

		await templates.save(catalog.serializer.toData(template));
	}

	async function settle(): Promise<void> {
		await fixture.whenStable();
		await new Promise((resolve) => setTimeout(resolve));
		await fixture.whenStable();
	}

	function button(text: string): HTMLButtonElement {
		const found = [...host.querySelectorAll('button')].find(
			(item) => item.textContent?.trim() === text,
		);

		if (!found) {
			throw new Error(`Expected a "${text}" button.`);
		}

		return found;
	}

	function dateInput(id: string): HTMLInputElement {
		const found = host.querySelector<HTMLInputElement>(
			`[data-element-id="${id}"] input[type="date"]`,
		);

		if (!found) {
			throw new Error(`Expected the date input of "${id}".`);
		}

		return found;
	}

	async function setDate(id: string, value: string): Promise<void> {
		const input = dateInput(id);

		input.value = value;
		input.dispatchEvent(new Event('change'));
		await fixture.whenStable();
	}

	it('explains the missing setup without a template store', async () => {
		await render({ templateId: 'tpl' }, { templateStore: false });

		expect(host.textContent).toContain("The filler isn't set up");
	});

	it('opens a new document with the toolbar and the pages', async () => {
		await render();

		expect(host.querySelector('doc-filler-toolbar')).toBeTruthy();
		expect(host.querySelectorAll('doc-filler-page')).toHaveLength(1);
		expect(fixture.componentInstance.hasUnsavedChanges()).toBe(false);
	});

	it('shows an error with Try again when the template is missing', async () => {
		await render({ templateId: 'missing' });

		expect(host.textContent).toContain("The template couldn't be loaded.");

		fixture.componentRef.setInput('templateId', 'tpl');
		await settle();

		expect(host.querySelector('doc-filler-toolbar')).toBeTruthy();
	});

	it('retries the same request', async () => {
		await render({ documentId: 'gone' });
		const load = vi.spyOn(documents, 'load');

		expect(host.textContent).toContain("The draft couldn't be loaded.");

		button('Try again').click();
		await settle();

		expect(load).toHaveBeenCalledWith('gone');
	});

	it('moves to the next required field from the toolbar', async () => {
		await render();

		button('2 required fields left').click();
		expect(document.activeElement).toBe(dateInput('first'));

		button('2 required fields left').click();
		expect(document.activeElement).toBe(dateInput('second'));

		await setDate('second', '2026-12-23');
		button('1 required field left').click();
		expect(document.activeElement).toBe(dateInput('first'));
	});

	it('saves the draft and reports it to the host', async () => {
		await render();
		await setDate('first', '2026-12-23');

		expect(fixture.componentInstance.hasUnsavedChanges()).toBe(true);

		button('Save draft').click();
		await vi.waitFor(() => expect(saved).toHaveLength(1));

		expect(saved[0].status).toBe('draft');
		expect(fixture.componentInstance.hasUnsavedChanges()).toBe(false);
	});

	async function completeDocument(): Promise<void> {
		await setDate('first', '2026-12-23');
		await setDate('second', '2026-12-24');
		button('Complete').click();
		await fixture.whenStable();
		const confirm = [...host.querySelectorAll('doc-dialog button')].find(
			(item) => item.textContent?.trim() === 'Complete',
		);

		if (!(confirm instanceof HTMLButtonElement)) {
			throw new Error('Expected the confirm button.');
		}

		confirm.click();
		await vi.waitFor(() => expect(completed).toHaveLength(1));
		await fixture.whenStable();
	}

	it('downloads the completed document as a PDF from the host renderer', async () => {
		const renderPdf = vi.fn(async () => new Blob(['%PDF'], { type: 'application/pdf' }));
		await render({ templateId: 'tpl' }, { pdfRenderer: { render: renderPdf } });
		URL.createObjectURL = (): string => 'blob:test/pdf';
		URL.revokeObjectURL = (): void => undefined;
		const saves: string[] = [];
		const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
			this: HTMLAnchorElement,
		) {
			saves.push(this.download);
		});

		await completeDocument();
		button('Download PDF').click();

		await vi.waitFor(() => expect(saves).toEqual(['Lease.pdf']));
		expect(renderPdf).toHaveBeenCalledTimes(1);
		click.mockRestore();
	});

	it('says why a PDF could not be made', async () => {
		await render(
			{ templateId: 'tpl' },
			{
				pdfRenderer: {
					render: async () => {
						throw new Error('offline');
					},
				},
			},
		);

		await completeDocument();
		button('Download PDF').click();
		await vi.waitFor(() => expect(host.textContent).toContain("The PDF couldn't be made."));

		expect(host.querySelector('.banner[role="alert"]')?.textContent).toContain('PDF');
	});

	it('asks before completing, then completes, saves and shows it read-only', async () => {
		await render();
		await setDate('first', '2026-12-23');
		await setDate('second', '2026-12-24');

		button('Complete').click();
		await fixture.whenStable();

		expect(host.querySelector('doc-dialog dialog')?.hasAttribute('open')).toBe(true);

		button('Keep filling').click();
		await fixture.whenStable();
		expect(completed).toEqual([]);

		button('Complete').click();
		await fixture.whenStable();
		const confirm = [...host.querySelectorAll('doc-dialog button')].find(
			(item) => item.textContent?.trim() === 'Complete',
		);

		if (!(confirm instanceof HTMLButtonElement)) {
			throw new Error('Expected the confirm button.');
		}

		confirm.click();
		await vi.waitFor(() => expect(completed).toHaveLength(1));
		await fixture.whenStable();

		expect(completed[0].isCompleted).toBe(true);
		expect((await documents.list())[0].status).toBe('completed');
		expect(saved).toEqual([]);
		expect(host.textContent).toContain('Completed');
		expect(host.querySelector('input[type="date"]')).toBeNull();
		// Complete is gone, so focus moves to the completion date.
		await vi.waitFor(() =>
			expect(document.activeElement?.closest('doc-filler-toolbar')).not.toBeNull(),
		);
		expect(document.activeElement?.textContent).toContain('Completed');
	});

	it('starts again with new data until something is filled in', async () => {
		await render({ templateId: 'tpl', data: { name: 'Ada' } });
		const first = host.querySelector<HTMLTextAreaElement>('[data-element-id="name"] textarea');

		expect(first?.value).toBe('Ada');

		fixture.componentRef.setInput('data', { name: 'Grace' });
		await settle();

		const textarea = host.querySelector<HTMLTextAreaElement>(
			'[data-element-id="name"] textarea',
		);

		expect(textarea?.value).toBe('Grace');

		await setDate('first', '2026-12-23');
		fixture.componentRef.setInput('data', { name: 'Linus' });
		await settle();

		expect(
			host.querySelector<HTMLTextAreaElement>('[data-element-id="name"] textarea')?.value,
		).toBe('Grace');
		expect(dateInput('first').value).toBe('2026-12-23');
	});

	it('keeps the open document when the host names it after a save', async () => {
		await render();
		await setDate('first', '2026-12-23');
		button('Save draft').click();
		await vi.waitFor(() => expect(saved).toHaveLength(1));
		await setDate('second', '2026-12-24');
		const load = vi.spyOn(documents, 'load');

		fixture.componentRef.setInput('documentId', saved[0].id);
		await settle();

		expect(load).not.toHaveBeenCalled();
		expect(dateInput('second').value).toBe('2026-12-24');
		expect(fixture.componentInstance.hasUnsavedChanges()).toBe(true);
	});

	it('resumes a draft the host passes in', async () => {
		await render();
		await setDate('first', '2026-12-23');
		button('Save draft').click();
		await vi.waitFor(() => expect(saved).toHaveLength(1));
		const stored = await documents.load(saved[0].id);

		TestBed.resetTestingModule();
		await render({ document: stored });

		expect(dateInput('first').value).toBe('2026-12-23');
	});
});
