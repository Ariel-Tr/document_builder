import { CustomIconName } from '../../shared/icons/custom-icons';

/** Palette icons for the built-in element types. Host types use `docSquare`. */
export const ELEMENT_ICONS: Readonly<Record<string, CustomIconName>> = {
	text: 'docText',
	boundField: 'docBraces',
	date: 'docCalendar',
	image: 'docImage',
	rectangle: 'docSquare',
	ellipse: 'docCircle',
	line: 'docLine',
	barcode: 'docQrCode',
	signature: 'docSignature',
	watermark: 'docStamp',
};
