import { DocumentElement } from '../model/document-element.model';
import { PropertySchema } from '../model/property-schema.model';
import { ElementPlacement } from '../types/element-placement.type';
import { ElementProps } from '../types/element-props.type';
import { ElementSource } from '../types/element-source.type';
import { IElementInit } from './element-init.interface';

/** Registers an element type: how to create it, load it and edit it. */
export interface IElementDefinition<E extends DocumentElement = DocumentElement> {
	readonly type: string;
	/** Translation key for the element's name in the palette. */
	readonly labelKey: string;
	readonly placement: ElementPlacement;
	readonly schema: PropertySchema<ElementProps>;
	create(init: IElementInit, id: string): E;
	fromData(data: ElementSource): E;
}
