import { FieldType } from 'document-builder/core';
import { CustomIconName } from '../../shared/icons/custom-icons';

/** Icons for the data field types in the field picker. */
export const FIELD_TYPE_ICONS: Readonly<Record<FieldType, CustomIconName>> = {
	text: 'docText',
	number: 'docHash',
	currency: 'docCoins',
	date: 'docCalendar',
	boolean: 'docToggle',
	imageUrl: 'docImage',
};
