import { IFieldDefinition } from 'document-builder/core';

/** What Generate from data placed, and the fields the page limit left out. */
export interface IGenerateResult {
	readonly added: number;
	readonly skipped: readonly IFieldDefinition[];
}
