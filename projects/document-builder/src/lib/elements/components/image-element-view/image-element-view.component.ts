import { Component, computed, inject } from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import { ImageElement, ImageElementProps } from 'document-builder/core';
import { AssetUrlService } from '../../../assets/services/asset-url.service';
import { TranslatePipe } from '../../../i18n/pipes/translate.pipe';
import { iconProvider } from '../../../shared/icons/custom-icons';
import { ElementViewDirective } from '../../directives/element-view.directive';
import { ElementCss } from '../../model/element-css.model';

/** Draws an image from an asset, a data URL or the filler's upload. */
@Component({
	selector: 'doc-image-element-view',
	imports: [NgIcon, TranslatePipe],
	viewProviders: [iconProvider],
	templateUrl: './image-element-view.component.html',
	styleUrl: './image-element-view.component.scss',
})
export class ImageElementViewComponent extends ElementViewDirective<
	ImageElementProps,
	ImageElement
> {
	private readonly assets = inject(AssetUrlService);

	protected readonly url = computed<string | null>(() => {
		this.props();
		const value = this.value();
		let uploaded: string | null = null;

		if (value?.kind === 'image') {
			uploaded = value.assetId;
		}

		const source = this.element().imageSource(this.context(), uploaded);

		if (source.kind === 'asset') {
			return this.assets.url(source.assetId);
		}

		if (source.kind === 'url') {
			return source.url;
		}

		return null;
	});

	/** Translation key describing an empty image in the designer. */
	protected readonly emptyKey = computed(() => `designer.image.empty.${this.props().source}`);

	protected readonly frameStyle = computed(() => {
		const props = this.props();

		return {
			border: ElementCss.border(props.borderWidth, 'solid', this.common().color),
			'border-radius': `${props.borderRadius}pt`,
		};
	});

	protected readonly objectFit = computed(() => {
		const fit = this.props().fit;

		if (fit === 'stretch') {
			return 'fill';
		}

		return fit;
	});
}
