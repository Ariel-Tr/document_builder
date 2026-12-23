import { TestBed } from '@angular/core/testing';
import {
	DocumentElement,
	ElementDefinition,
	ElementInputKind,
	ElementProps,
	PropertySchema,
} from 'document-builder/core';
import { provideDocumentBuilder } from '../../config/provide-document-builder';
import { ShapeElementViewComponent } from '../components/shape-element-view/shape-element-view.component';
import { TextualElementViewComponent } from '../components/textual-element-view/textual-element-view.component';
import { ElementCatalogService } from './element-catalog.service';

/** A host-defined element type. */
class StampElement extends DocumentElement {
	inputKind(): ElementInputKind | null {
		return null;
	}
}

const STAMP = new ElementDefinition<ElementProps, StampElement>({
	type: 'stamp',
	labelKey: 'element.stamp',
	schema: new PropertySchema<ElementProps>([]),
	factory: (state) => new StampElement(state),
});

describe('ElementCatalogService', () => {
	function catalog(withStamp = false): ElementCatalogService {
		let elements: { definition: typeof STAMP; view: typeof ShapeElementViewComponent }[] = [];

		if (withStamp) {
			elements = [{ definition: STAMP, view: ShapeElementViewComponent }];
		}

		TestBed.configureTestingModule({ providers: [provideDocumentBuilder({ elements })] });

		return TestBed.inject(ElementCatalogService);
	}

	it('has a view for every built-in type', () => {
		const service = catalog();

		for (const definition of service.definitions()) {
			expect(service.view(definition.type), definition.type).not.toBeNull();
		}

		expect(service.view('text')).toBe(TextualElementViewComponent);
		expect(service.view('unknown')).toBeNull();
	});

	it("adds the host's element types with their views", () => {
		const service = catalog(true);

		expect(service.registry.has('stamp')).toBe(true);
		expect(service.view('stamp')).toBe(ShapeElementViewComponent);
		expect(service.definitions().at(-1)?.type).toBe('stamp');
	});

	it('lists definitions by placement', () => {
		const service = catalog();

		expect(service.definitions('watermark').map((definition) => definition.type)).toEqual([
			'watermark',
		]);
		expect(
			service.definitions('page').some((definition) => definition.type === 'watermark'),
		).toBe(false);
	});
});
