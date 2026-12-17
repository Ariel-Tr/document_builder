import { Component, computed, inject } from '@angular/core';
import { BarcodeElement, BarcodeElementProps, BarcodeEncodingError } from 'document-builder/core';
import { TranslatePipe } from '../../../i18n/pipes/translate.pipe';
import { ElementViewDirective } from '../../directives/element-view.directive';
import { ElementCatalogService } from '../../services/element-catalog.service';
import { BarcodeViewState } from '../../types/barcode-view-state.type';

/** Draws a QR code or barcode as SVG from fixed text or a data value. */
@Component({
	selector: 'doc-barcode-element-view',
	imports: [TranslatePipe],
	templateUrl: './barcode-element-view.component.html',
	styleUrl: './barcode-element-view.component.scss',
})
export class BarcodeElementViewComponent extends ElementViewDirective<
	BarcodeElementProps,
	BarcodeElement
> {
	private readonly catalog = inject(ElementCatalogService);

	/** Only the colour, so moving the element doesn't encode the symbol again. */
	private readonly color = computed(() => this.common().color);

	protected readonly content = computed(() => {
		this.props();

		return this.element().content(this.context());
	});

	protected readonly state = computed<BarcodeViewState>(() => {
		const props = this.props();
		const content = this.content();

		if (content === '') {
			return { kind: 'empty' };
		}

		if (!this.catalog.barcodes.has(props.format)) {
			return { kind: 'invalid' };
		}

		const encoder = this.catalog.barcodes.get(props.format);

		try {
			const drawing = encoder.drawing(content, {
				color: this.color(),
				background: props.backgroundColor,
				errorCorrection: props.errorCorrection,
			});

			return { kind: 'drawing', drawing, linear: encoder.dimension === 'linear' };
		} catch (error) {
			if (error instanceof BarcodeEncodingError) {
				return { kind: 'invalid' };
			}

			throw error;
		}
	});

	protected readonly background = computed(() => this.props().backgroundColor ?? 'transparent');
}
