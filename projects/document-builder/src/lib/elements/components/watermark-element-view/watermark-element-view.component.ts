import { Component, computed, inject } from '@angular/core';
import { WatermarkElement, WatermarkElementProps } from 'document-builder/core';
import { AssetUrlService } from '../../../assets/services/asset-url.service';
import { WATERMARK_TILE_LIMIT } from '../../data/watermark-tile-limit.data';
import { ElementViewDirective } from '../../directives/element-view.directive';
import { IWatermarkCopy } from '../../interfaces/watermark-copy.interface';
import { ElementCss } from '../../model/element-css.model';

/**
 * Draws a watermark across a whole page. `centred` draws one copy at the element's box;
 * `tiled` repeats the box across the page, anchored at the box, `tileGap` points apart.
 * Each copy is rotated on its own, so tiles fill the corners of the page.
 */
@Component({
	selector: 'doc-watermark-element-view',
	templateUrl: './watermark-element-view.component.html',
	styleUrl: './watermark-element-view.component.scss',
	host: { '[style.opacity]': 'common().opacity' },
})
export class WatermarkElementViewComponent extends ElementViewDirective<
	WatermarkElementProps,
	WatermarkElement
> {
	private readonly assets = inject(AssetUrlService);

	protected readonly text = computed(() => {
		this.props();

		return this.element().displayText(this.context());
	});

	protected readonly imageUrl = computed(() => {
		const props = this.props();

		if (props.content !== 'image' || props.assetId === null) {
			return null;
		}

		return this.assets.url(props.assetId);
	});

	protected readonly textStyle = computed(() => {
		const props = this.props();

		return {
			'font-family': ElementCss.fontFamily(props.fontFamily),
			'font-size': `${props.fontSize}pt`,
			'font-weight': ElementCss.fontWeight(props.fontWeight),
			color: this.common().color,
		};
	});

	protected readonly copyStyle = computed(() => {
		const common = this.common();

		return {
			width: `${common.box.width}%`,
			height: `${common.box.height}%`,
			transform: `rotate(${common.rotation}deg)`,
		};
	});

	protected readonly copies = computed<readonly IWatermarkCopy[]>(() => {
		const box = this.common().box;
		const props = this.props();

		if (props.layout === 'centred') {
			return [{ key: '0:0', left: `${box.x}%`, top: `${box.y}%` }];
		}

		const columns = WatermarkElementViewComponent.range(box.x, box.width);
		const rows = WatermarkElementViewComponent.range(box.y, box.height);
		const copies: IWatermarkCopy[] = [];

		for (const row of rows) {
			for (const column of columns) {
				copies.push({
					key: `${column}:${row}`,
					left: `calc(${box.x}% + ${column} * (${box.width}% + ${props.tileGap}pt))`,
					top: `calc(${box.y}% + ${row} * (${box.height}% + ${props.tileGap}pt))`,
				});
			}
		}

		return copies;
	});

	/** Tile offsets that cover the page on both sides of the anchor box. */
	private static range(start: number, size: number): number[] {
		const before = Math.min(WATERMARK_TILE_LIMIT, Math.ceil(start / size) + 1);
		const after = Math.min(WATERMARK_TILE_LIMIT, Math.ceil((100 - start) / size) + 1);
		const offsets: number[] = [];

		for (let offset = -before; offset <= after; offset++) {
			offsets.push(offset);
		}

		return offsets;
	}
}
