import { TestBed } from '@angular/core/testing';
import {
	DocumentPage,
	DocumentTemplate,
	IPdfRenderer,
	IPrintSnapshot,
} from 'document-builder/core';
import { FillerTestBed } from '../../testing/model/filler-test-bed.model';
import { DocumentExportService } from './document-export.service';

describe('DocumentExportService', () => {
	const PDF = new Blob(['%PDF-1.7'], { type: 'application/pdf' });
	let bed: FillerTestBed;
	let rendered: IPrintSnapshot[];

	async function open(options: { renderer?: IPdfRenderer | null } = {}): Promise<void> {
		rendered = [];

		let renderer: IPdfRenderer | undefined = {
			render: async (snapshot) => {
				rendered.push(snapshot);

				return PDF;
			},
		};

		if (options.renderer !== undefined) {
			renderer = options.renderer ?? undefined;
		}

		bed = FillerTestBed.create({ config: { pdfRenderer: renderer } });
		await bed.saveTemplate(
			[bed.element('text', { id: 'greeting', props: { text: 'Dear {{name}}' } })],
			{ name: 'Offer letter' },
		);
		await bed.open({ data: { name: 'Ada' } });
	}

	function service(): DocumentExportService {
		return TestBed.inject(DocumentExportService);
	}

	function template(): DocumentTemplate {
		return bed.session.template() as DocumentTemplate;
	}

	it('builds the print HTML of the document', async () => {
		await open();

		const snapshot = await service().snapshot(bed.document, template());

		expect(snapshot.title).toBe('Offer letter');
		expect(snapshot.pageCount).toBe(1);
		expect(snapshot.html).toContain('<title>Offer letter</title>');
		expect(snapshot.html).toContain('@page doc-page-1 { size: 210mm 297mm; margin: 0; }');
		expect(snapshot.html).toContain('Dear Ada');
		expect(snapshot.html).toContain('data-doc-theme="light"');
	});

	it('loads the template version the document was filled from when none is given', async () => {
		await open();

		const snapshot = await service().snapshot(bed.document);

		expect(snapshot.html).toContain('Dear Ada');
	});

	it('refuses a template version the document was not filled from', async () => {
		await open();
		const other = new DocumentTemplate({
			id: 'tpl',
			name: 'Other',
			version: 9,
			pages: [new DocumentPage({ id: 'p-1' })],
		});

		await expect(service().snapshot(bed.document, other)).rejects.toThrow();
		expect(service().error()).toBe('export.error.version');
	});

	it('hands the snapshot to the host renderer and gives back its PDF', async () => {
		await open();
		const exporter = service();

		const pdf = exporter.export(bed.document, template());

		expect(exporter.loading()).toBe(true);
		expect(await pdf).toBe(PDF);
		expect(exporter.loading()).toBe(false);
		expect(rendered.map((snapshot) => snapshot.title)).toEqual(['Offer letter']);
	});

	it('says when there is no renderer, or the renderer failed', async () => {
		await open({ renderer: null });

		expect(service().available).toBe(false);
		await expect(service().export(bed.document, template())).rejects.toThrow();
		expect(service().error()).toBe('export.error.noRenderer');

		TestBed.resetTestingModule();
		await open({
			renderer: {
				render: async () => {
					throw new Error('Chrome crashed');
				},
			},
		});

		await expect(service().export(bed.document, template())).rejects.toThrow();
		expect(service().error()).toBe('export.error.render');
	});

	it('saves the PDF named after the template', async () => {
		await open();
		URL.createObjectURL = (): string => 'blob:test/pdf';
		URL.revokeObjectURL = (): void => undefined;
		const names: string[] = [];
		const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
			this: HTMLAnchorElement,
		) {
			names.push(this.download);
		});

		expect(await service().download(bed.document, template())).toBe(true);
		expect(names).toEqual(['Offer letter.pdf']);
		click.mockRestore();
	});

	it('resolves false from a failed download and keeps the reason', async () => {
		await open({ renderer: null });

		expect(await service().download(bed.document, template())).toBe(false);
		expect(service().error()).toBe('export.error.noRenderer');
	});
});
