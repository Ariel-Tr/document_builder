import { TestBed } from '@angular/core/testing';
import { provideDocumentBuilder } from '../../../config/provide-document-builder';
import { ElementViewHarness } from '../../../testing/model/element-view-harness.model';

describe('WatermarkElementViewComponent', () => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers: [provideDocumentBuilder()] });
	});

	it('draws one centred copy of its text, rotated', async () => {
		const view = await ElementViewHarness.render('watermark', {
			init: { props: { text: 'DRAFT' }, rotation: 315 },
		});

		expect(view.host.querySelectorAll('.copy')).toHaveLength(1);
		expect(view.text).toBe('DRAFT');
		expect(view.style('.copy').transform).toBe('rotate(315deg)');
	});

	it('tiles copies across the whole page', async () => {
		const view = await ElementViewHarness.render('watermark', {
			init: { props: { text: 'COPY', layout: 'tiled' } },
		});

		expect(view.host.querySelectorAll('.copy').length).toBeGreaterThan(4);
	});

	it('draws text in its font, size and colour', async () => {
		const view = await ElementViewHarness.render('watermark', {
			init: { props: { text: 'DRAFT', fontSize: 40 }, color: '#ff0000' },
		});
		const style = view.style('.text');

		expect(style.fontSize).toBe('40pt');
		expect(style.color).toBe('rgb(255, 0, 0)');
	});
});
