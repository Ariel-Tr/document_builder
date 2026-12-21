import { IFieldDefinition } from 'document-builder/core';
import { IDocumentBuilderConfig } from '../../config/interfaces/document-builder-config.interface';

/** Setup for `DesignerTestBed.create()`. */
export interface IDesignerTestOptions {
	/** Config besides the template store, which the test bed always provides. */
	readonly config?: IDocumentBuilderConfig;
	readonly fields?: readonly IFieldDefinition[];
}
