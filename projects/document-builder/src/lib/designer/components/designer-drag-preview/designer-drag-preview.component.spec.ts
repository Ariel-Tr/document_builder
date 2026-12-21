import { ElementRegistry } from 'document-builder/core';
import { DesignerTestBed } from '../../../testing/model/designer-test-bed.model';
import { IPaletteDrag } from '../../interfaces/palette-drag.interface';
import { DesignerDragPreviewComponent } from './designer-drag-preview.component';

describe('DesignerDragPreviewComponent', () => {
	const element = ElementRegistry.withBuiltIns().create('rectangle', { opacity: 0.5 });

	async function render(drag: Partial<IPaletteDrag> = {}): Promise<HTMLElement> {
		const bed = await DesignerTestBed.create();
		const fixture = await bed.render(DesignerDragPreviewComponent, {
			drag: {
				element,
				x: 300,
				y: 200,
				widthMm: 30,
				heightMm: 15,
				scale: 1.5,
				overPage: true,
				...drag,
			},
			origin: { x: 100, y: 50 },
		});

		return fixture.nativeElement;
	}

	function preview(host: HTMLElement): HTMLElement {
		const found = host.querySelector<HTMLElement>('.preview');

		if (!found) {
			throw new Error('Expected the preview.');
		}

		return found;
	}

	it('draws the element at its size and zoom where it will land', async () => {
		const host = await render();

		expect(preview(host).style).toMatchObject({
			left: '200px',
			top: '150px',
			width: '30mm',
			height: '15mm',
			transform: 'scale(1.5)',
		});
		expect(host.querySelector('doc-shape-element-view')).not.toBeNull();
		expect(host.querySelector<HTMLElement>('.view')?.style.opacity).toBe('0.5');
		expect(preview(host).classList).not.toContain('away');
	});

	it('fades while it is away from every page', async () => {
		const host = await render({ overPage: false });

		expect(preview(host).classList).toContain('away');
	});
});
