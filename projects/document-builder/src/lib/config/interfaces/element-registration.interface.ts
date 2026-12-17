import { Type } from '@angular/core';
import { IElementDefinition } from 'document-builder/core';

/**
 * A host-defined element type: its core definition and the component that draws it.
 * `view` is a component that extends `ElementViewDirective`.
 */
export interface IElementRegistration {
	readonly definition: IElementDefinition;
	readonly view: Type<object>;
}
