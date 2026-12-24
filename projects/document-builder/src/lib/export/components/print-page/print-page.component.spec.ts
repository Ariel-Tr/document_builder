import { ComponentFixture } from '@angular/core/testing';
import { DocumentTemplate, WatermarkElement } from 'document-builder/core';
import { FillerTestBed } from '../../../testing/model/filler-test-bed.model';
import { PrintPageComponent } from './print-page.component';

describe('PrintPageComponent', () => {
	let bed: FillerTestBed;
	let fixture: ComponentFixture<PrintPageComponent>;
	let host: HTMLElement;

	async function render(): Promise<void> {
		bed = FillerTestBed.create();
		await bed.saveTemplate(
			[
				bed.element('text', { id: 'greeting', props: { text: 'Hello {{name}}' } }),
				bed.element('date', { id: 'signed-on', props: { source: 'filler' } }),
				bed.element('text', {
					id: 'note',
					fillerMovable: true,
					box: { x: 10, y: 10, width: 20, height: 5 },
					opacity: 0.5,
					props: { text: 'Note' },
				}),
			],
			{
				watermarks: [
					watermark('draft', 'below', 'DRAFT'),
					watermark('copy', 'above', 'COPY'),
				],
			},
		);
		await bed.open({ data: { name: 'Ada' } });
		bed.session.setInput(bed.find('signed-on'), { kind: 'date', value: '2026-12-23' });
		bed.session.moveElement(bed.find('note'), { x: 50, y: 60, width: 20, height: 5 });

		const template = bed.session.template() as DocumentTemplate;

		fixture = await bed.render(PrintPageComponent, {
			page: template.pages[0],
			document: bed.document,
			watermarks: template.watermarks,
			context: bed.session.context(),
			pageName: 'doc-page-1',
		});
		host = fixture.nativeElement;
	}

	function watermark(id: string, layer: 'below' | 'above', text: string): WatermarkElement {
		const element = bed.element('watermark', { id, props: { text, layer } });

		if (!(element instanceof WatermarkElement)) {
			throw new Error('Expected a watermark.');
		}

		return element;
	}

	function frameOf(text: string): HTMLElement {
		const frame = [...host.querySelectorAll<HTMLElement>('.frame')].find((item) =>
			item.textContent?.includes(text),
		);

		if (!frame) {
			throw new Error(`Expected an element showing "${text}".`);
		}

		return frame;
	}

	it('is paper of the page size, tied to its @page', async () => {
		await render();
		const sheet = host.querySelector<HTMLElement>('.sheet');

		expect(sheet?.getAttribute('data-print-page')).toBe('doc-page-1');
		expect(sheet?.style.width).toBe('210mm');
		expect(sheet?.style.height).toBe('297mm');
	});

	it('shows the data and the filler values as the filler does', async () => {
		await render();

		expect(frameOf('Hello Ada')).toBeTruthy();
		expect(frameOf('23/12/2026')).toBeTruthy();
	});

	it('draws an element where the filler moved it, with its opacity', async () => {
		await render();
		const note = frameOf('Note');

		expect(note.style.left).toBe('50%');
		expect(note.style.top).toBe('60%');
		expect(note.querySelector<HTMLElement>('.view')?.style.opacity).toBe('0.5');
	});

	it('puts watermarks below the content and above it', async () => {
		await render();
		const layers = host.querySelectorAll<HTMLElement>('.layer');

		expect(layers[0].textContent).toContain('DRAFT');
		expect(layers[1].textContent).toContain('COPY');
		expect(layers[1].style.zIndex).toBe('4');
	});

	it('has nothing to fill in or press', async () => {
		await render();

		expect(host.querySelectorAll('input, textarea, button, [tabindex]').length).toBe(0);
	});
});
