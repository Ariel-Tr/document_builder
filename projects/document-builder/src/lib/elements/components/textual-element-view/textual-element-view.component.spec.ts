import { TestBed } from '@angular/core/testing';
import { provideDocumentBuilder } from '../../../config/provide-document-builder';
import { ElementViewHarness } from '../../../testing/model/element-view-harness.model';

describe('TextualElementViewComponent', () => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers: [provideDocumentBuilder()] });
	});

	it('draws text with its tokens filled from the data', async () => {
		const view = await ElementViewHarness.render('text', {
			init: { props: { text: 'Dear {{client.name}}' } },
			data: { client: { name: 'Ada' } },
		});

		expect(view.text).toBe('Dear Ada');
	});

	it('shows the element name on an empty text in the designer, and nothing elsewhere', async () => {
		const view = await ElementViewHarness.render('text');

		expect(view.text).toBe('Text');
		expect(view.host.querySelector('.placeholder')).not.toBeNull();

		await view.mode('fill');

		expect(view.text).toBe('');
	});

	it('shows the bound path of a data field without a value in the designer', async () => {
		const view = await ElementViewHarness.render('boundField', {
			init: { props: { path: 'client.name' } },
		});

		expect(view.text).toBe('{{client.name}}');
	});

	it('formats a bound value with its prefix, suffix and currency', async () => {
		const view = await ElementViewHarness.render('boundField', {
			init: {
				props: { path: 'total', format: 'currency', currency: 'EUR', prefix: 'Total: ' },
			},
			data: { total: 12.5 },
		});

		expect(view.text).toContain('Total:');
		expect(view.text).toContain('12.50');
		expect(view.text).toContain('€');
	});

	it("shows the filler's date in the element's format", async () => {
		const view = await ElementViewHarness.render('date', {
			mode: 'fill',
			value: { kind: 'date', value: '2026-12-21' },
		});

		expect(view.text).toBe('21/12/2026');
	});

	it('styles the text from its props, in points', async () => {
		const view = await ElementViewHarness.render('text', {
			init: { props: { text: 'Hi', fontSize: 14, borderStyle: 'solid', borderWidth: 2 } },
		});
		const style = view.style('.content');

		expect(style.fontSize).toBe('14pt');
		expect(style.border).toContain('2pt solid');
	});
});
