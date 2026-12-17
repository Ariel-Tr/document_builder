import { WatermarkElement } from '../../elements/model/watermark-element.model';

export interface IRemovedWatermark {
	readonly watermark: WatermarkElement;
	readonly index: number;
}
