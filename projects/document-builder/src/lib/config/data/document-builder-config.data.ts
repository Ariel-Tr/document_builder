import { InjectionToken } from '@angular/core';
import { IDocumentBuilderConfig } from '../interfaces/document-builder-config.interface';

export const DOCUMENT_BUILDER_CONFIG = new InjectionToken<IDocumentBuilderConfig>(
  'DOCUMENT_BUILDER_CONFIG',
);
