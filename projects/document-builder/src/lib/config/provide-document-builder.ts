import { EnvironmentProviders, makeEnvironmentProviders } from '@angular/core';
import { DOCUMENT_BUILDER_CONFIG } from './data/document-builder-config.data';
import { IDocumentBuilderConfig } from './interfaces/document-builder-config.interface';

/** Registers the document builder in the host app's `ApplicationConfig.providers`. */
export function provideDocumentBuilder(config: IDocumentBuilderConfig = {}): EnvironmentProviders {
  return makeEnvironmentProviders([{ provide: DOCUMENT_BUILDER_CONFIG, useValue: config }]);
}
