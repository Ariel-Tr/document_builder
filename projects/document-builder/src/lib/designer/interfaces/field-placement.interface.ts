import { IFieldDefinition } from 'document-builder/core';
import { IRect } from '../../shared/interfaces/rect.interface';

/** Where Generate from data puts one field's label and value. */
export interface IFieldPlacement {
	readonly field: IFieldDefinition;
	/** 0 is the last existing page; 1 and up are pages added after it. */
	readonly page: number;
	readonly label: IRect;
	readonly value: IRect;
}
