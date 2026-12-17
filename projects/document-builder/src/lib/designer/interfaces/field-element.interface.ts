import { PropertyValue } from 'document-builder/core';

/** The element type and props that show one data field. */
export interface IFieldElement {
	readonly type: string;
	readonly props: Readonly<Record<string, PropertyValue>>;
}
