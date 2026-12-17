import { inject, Injectable, Type } from '@angular/core';
import {
	BarcodeEncoderRegistry,
	ElementPlacement,
	ElementRegistry,
	IElementDefinition,
	TemplateSerializer,
} from 'document-builder/core';
import { DOCUMENT_BUILDER_CONFIG } from '../../config/data/document-builder-config.data';
import { BUILT_IN_ELEMENT_VIEWS } from '../data/built-in-element-views.data';

/**
 * Every element type the plugin knows, with the component that draws it: the built-in
 * types plus the host's `elements` from `provideDocumentBuilder()`.
 */
@Injectable({ providedIn: 'root' })
export class ElementCatalogService {
	private readonly config = inject(DOCUMENT_BUILDER_CONFIG, { optional: true });
	private readonly views = new Map<string, Type<object>>(Object.entries(BUILT_IN_ELEMENT_VIEWS));

	readonly registry = ElementRegistry.withBuiltIns();
	readonly barcodes = BarcodeEncoderRegistry.withBuiltIns();
	readonly serializer = new TemplateSerializer(this.registry);

	constructor() {
		for (const registration of this.config?.elements ?? []) {
			this.registry.register(registration.definition);
			this.views.set(registration.definition.type, registration.view);
		}
	}

	/** The component that draws `type`, or `null` for a type without a view. */
	view(type: string): Type<object> | null {
		return this.views.get(type) ?? null;
	}

	/** Definitions in palette order, optionally only those with one placement. */
	definitions(placement?: ElementPlacement): readonly IElementDefinition[] {
		const definitions = this.registry.list();

		if (!placement) {
			return definitions;
		}

		return definitions.filter((definition) => definition.placement === placement);
	}
}
