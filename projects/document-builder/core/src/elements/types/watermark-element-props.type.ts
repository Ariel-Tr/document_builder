export type WatermarkElementProps = {
	readonly content: 'text' | 'image';
	/** May contain `{{path}}` tokens. */
	readonly text: string;
	readonly assetId: string | null;
	readonly fontFamily: 'sans' | 'serif' | 'mono';
	readonly fontSize: number;
	readonly fontWeight: 'normal' | 'medium' | 'semibold' | 'bold';
	/** `centred`: one copy at the element's box. `tiled`: repeated across the page. */
	readonly layout: 'centred' | 'tiled';
	/** Space between tiles, in points. */
	readonly tileGap: number;
	readonly pageScope: 'all' | 'selected';
	/** Pages the watermark appears on when `pageScope` is `selected`. */
	readonly pageIds: readonly string[];
	/** Paint above or below the page's elements. */
	readonly layer: 'above' | 'below';
};
