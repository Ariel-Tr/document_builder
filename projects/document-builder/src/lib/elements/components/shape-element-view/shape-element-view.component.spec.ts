import { TestBed } from '@angular/core/testing';
import { provideDocumentBuilder } from '../../../config/provide-document-builder';
import { ElementViewHarness } from '../../../testing/model/element-view-harness.model';

describe('ShapeElementViewComponent', () => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers: [provideDocumentBuilder()] });
	});

	it('draws a rectangle with its stroke, fill and corner radius', async () => {
		const view = await ElementViewHarness.render('rectangle', {
			init: { props: { fillColor: '#ff0000', cornerRadius: 4, strokeStyle: 'dashed' } },
		});
		const style = view.style('.shape');

		expect(style.border).toContain('1pt dashed');
		expect(style.backgroundColor).toBe('rgb(255, 0, 0)');
		expect(style.borderRadius).toBe('4pt');
	});

	it('draws an ellipse fully rounded', async () => {
		const view = await ElementViewHarness.render('ellipse');

		expect(view.style('.shape').borderRadius).toBe('50%');
	});

	it('draws no stroke at width 0', async () => {
		const view = await ElementViewHarness.render('rectangle', {
			init: { props: { strokeWidth: 0 } },
		});

		expect(view.style('.shape').borderStyle).toBe('none');
	});
});
