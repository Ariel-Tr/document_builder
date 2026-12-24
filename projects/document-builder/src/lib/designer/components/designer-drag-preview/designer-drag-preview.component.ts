import { NgComponentOutlet } from '@angular/common';
import { Component, computed, inject, input } from '@angular/core';
import { ElementCatalogService } from '../../../elements/services/element-catalog.service';
import { IPaletteDrag } from '../../interfaces/palette-drag.interface';
import { IPoint } from '../../../shared/interfaces/point.interface';
import { DesignerSchemaService } from '../../services/designer-schema.service';

/**
 * What a palette drag adds, drawn under the pointer at the page's zoom: where it would
 * land on the page under the pointer, or centred on the pointer elsewhere.
 */
@Component({
	selector: 'doc-designer-drag-preview',
	imports: [NgComponentOutlet],
	templateUrl: './designer-drag-preview.component.html',
	styleUrl: './designer-drag-preview.component.scss',
	host: { 'aria-hidden': 'true' },
})
export class DesignerDragPreviewComponent {
	private readonly catalog = inject(ElementCatalogService);
	private readonly schema = inject(DesignerSchemaService);

	readonly drag = input.required<IPaletteDrag>();
	/** Client position of the box the preview is placed in (fixed positions start there). */
	readonly origin = input.required<IPoint>();

	protected readonly view = computed(() => this.catalog.view(this.drag().element.type));

	protected readonly viewInputs = computed(() => {
		const element = this.drag().element;

		return {
			element,
			common: element.common,
			props: element.props,
			context: this.schema.context(),
			mode: 'design',
		};
	});
}
