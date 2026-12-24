import {
	DocumentElement,
	ElementInput,
	ElementProps,
	IElementCommon,
	IValueContext,
} from 'document-builder/core';
import { ElementViewMode } from '../../elements/types/element-view-mode.type';

/** The inputs of an element view, as `ngComponentOutlet` passes them. */
export interface IElementViewInputs {
	readonly element: DocumentElement;
	readonly common: IElementCommon;
	readonly props: ElementProps;
	readonly context: IValueContext;
	readonly mode: ElementViewMode;
	readonly value: ElementInput | null;
	readonly [input: string]: unknown;
}
