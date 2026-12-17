import { IElementDefinition } from '../interfaces/element-definition.interface';
import { BARCODE_ELEMENT_DEFINITION } from './barcode-element-definition.data';
import { BOUND_FIELD_ELEMENT_DEFINITION } from './bound-field-element-definition.data';
import { DATE_ELEMENT_DEFINITION } from './date-element-definition.data';
import { ELLIPSE_ELEMENT_DEFINITION } from './ellipse-element-definition.data';
import { IMAGE_ELEMENT_DEFINITION } from './image-element-definition.data';
import { LINE_ELEMENT_DEFINITION } from './line-element-definition.data';
import { RECTANGLE_ELEMENT_DEFINITION } from './rectangle-element-definition.data';
import { SIGNATURE_ELEMENT_DEFINITION } from './signature-element-definition.data';
import { TEXT_ELEMENT_DEFINITION } from './text-element-definition.data';
import { WATERMARK_ELEMENT_DEFINITION } from './watermark-element-definition.data';

/** Every element type that ships with the plugin, in palette order. */
export const BUILT_IN_ELEMENT_DEFINITIONS: readonly IElementDefinition[] = [
	TEXT_ELEMENT_DEFINITION,
	BOUND_FIELD_ELEMENT_DEFINITION,
	DATE_ELEMENT_DEFINITION,
	IMAGE_ELEMENT_DEFINITION,
	RECTANGLE_ELEMENT_DEFINITION,
	ELLIPSE_ELEMENT_DEFINITION,
	LINE_ELEMENT_DEFINITION,
	BARCODE_ELEMENT_DEFINITION,
	SIGNATURE_ELEMENT_DEFINITION,
	WATERMARK_ELEMENT_DEFINITION,
];
