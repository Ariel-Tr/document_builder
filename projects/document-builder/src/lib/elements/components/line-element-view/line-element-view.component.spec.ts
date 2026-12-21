import { TestBed } from '@angular/core/testing';
import { provideDocumentBuilder } from '../../../config/provide-document-builder';
import { ElementViewHarness } from '../../../testing/model/element-view-harness.model';

describe('LineElementViewComponent', () => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers: [provideDocumentBuilder()] });
	});

	it("draws the line in the element's colour, width and style", async () => {
		const view = await ElementViewHarness.render('line', {
			init: { color: '#0000ff', props: { strokeWidth: 2, strokeStyle: 'dotted' } },
		});

		expect(view.style('.line').borderBlockStart).toBe('2pt dotted rgb(0, 0, 255)');
	});
});
