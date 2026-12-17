import { IPropertyDescriptor, PropertyGroup } from 'document-builder/core';

/** One section of the properties panel and the rows in it. */
export interface IPropertySection {
	readonly group: PropertyGroup;
	readonly descriptors: readonly IPropertyDescriptor[];
}
