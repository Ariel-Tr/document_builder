import { Type } from '@angular/core';
import { BarcodeElementViewComponent } from '../components/barcode-element-view/barcode-element-view.component';
import { ImageElementViewComponent } from '../components/image-element-view/image-element-view.component';
import { LineElementViewComponent } from '../components/line-element-view/line-element-view.component';
import { ShapeElementViewComponent } from '../components/shape-element-view/shape-element-view.component';
import { SignatureElementViewComponent } from '../components/signature-element-view/signature-element-view.component';
import { TextualElementViewComponent } from '../components/textual-element-view/textual-element-view.component';
import { WatermarkElementViewComponent } from '../components/watermark-element-view/watermark-element-view.component';

/** The component that draws each built-in element type. */
export const BUILT_IN_ELEMENT_VIEWS: Readonly<Record<string, Type<object>>> = {
	text: TextualElementViewComponent,
	boundField: TextualElementViewComponent,
	date: TextualElementViewComponent,
	image: ImageElementViewComponent,
	rectangle: ShapeElementViewComponent,
	ellipse: ShapeElementViewComponent,
	line: LineElementViewComponent,
	barcode: BarcodeElementViewComponent,
	signature: SignatureElementViewComponent,
	watermark: WatermarkElementViewComponent,
};
