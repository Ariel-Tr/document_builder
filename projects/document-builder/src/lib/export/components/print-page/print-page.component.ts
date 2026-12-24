import { NgComponentOutlet } from '@angular/common';
import { Component, computed, inject, input } from '@angular/core';
import {
	DocumentElement,
	DocumentPage,
	FilledDocument,
	IElementCommon,
	IValueContext,
	WatermarkElement,
} from 'document-builder/core';
import { AssetUrlService } from '../../../assets/services/asset-url.service';
import { ElementBoxDirective } from '../../../elements/directives/element-box.directive';
import { ElementCatalogService } from '../../../elements/services/element-catalog.service';
import { IElementViewInputs } from '../../interfaces/element-view-inputs.interface';
import { IPrintEntry } from '../../interfaces/print-entry.interface';

/**
 * One page of the print HTML, drawn like the filler draws it: the imported background,
 * watermarks below the content, the elements where the filler left them with their
 * values, then watermarks above. Nothing on it can be focused or changed.
 */
@Component({
	selector: 'doc-print-page',
	imports: [NgComponentOutlet, ElementBoxDirective],
	templateUrl: './print-page.component.html',
	styleUrl: './print-page.component.scss',
})
export class PrintPageComponent {
	private readonly catalog = inject(ElementCatalogService);
	private readonly assets = inject(AssetUrlService);

	readonly page = input.required<DocumentPage>();
	readonly document = input.required<FilledDocument>();
	/** Every watermark of the template; the page draws the ones that apply to it. */
	readonly watermarks = input.required<readonly WatermarkElement[]>();
	readonly context = input.required<IValueContext>();
	/** The `@page` name that gives the page its paper size. */
	readonly pageName = input.required<string>();

	protected readonly size = computed(() => this.page().dimensions);

	protected readonly background = computed(() => {
		const assetId = this.page().backgroundAssetId;

		if (assetId === null) {
			return null;
		}

		return this.assets.url(assetId);
	});

	protected readonly below = computed(() => this.watermarkEntries('below'));
	protected readonly above = computed(() => this.watermarkEntries('above'));

	/** Above every element, so watermarks set to "above" cover the page content. */
	protected readonly topLayer = computed(() => this.page().elements.length + 1);

	/** The page's elements in paint order (first at the back), each with its view. */
	protected readonly entries = computed<readonly IPrintEntry[]>(() => {
		const document = this.document();
		const entries: IPrintEntry[] = [];

		this.page().elements.forEach((element, index) => {
			const view = this.catalog.view(element.type);

			if (view === null) {
				return;
			}

			entries.push({
				element,
				view,
				layer: index + 1,
				inputs: this.inputsFor(element, {
					...element.common,
					box: document.boxFor(element).toJSON(),
				}),
			});
		});

		return entries;
	});

	private watermarkEntries(layer: 'below' | 'above'): readonly IPrintEntry[] {
		const pageId = this.page().id;
		const entries: IPrintEntry[] = [];

		for (const watermark of this.watermarks()) {
			const view = this.catalog.view(watermark.type);

			if (view === null || watermark.props.layer !== layer || !watermark.appliesTo(pageId)) {
				continue;
			}

			entries.push({
				element: watermark,
				view,
				layer: 0,
				inputs: this.inputsFor(watermark, watermark.common),
			});
		}

		return entries;
	}

	private inputsFor(element: DocumentElement, common: IElementCommon): IElementViewInputs {
		return {
			element,
			common,
			props: element.props,
			context: this.context(),
			mode: 'print',
			value: this.document().input(element.id),
		};
	}
}
