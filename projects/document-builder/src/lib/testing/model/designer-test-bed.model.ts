import { Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DocumentPage, DocumentTemplate, MemoryTemplateStore } from 'document-builder/core';
import { provideDocumentBuilder } from '../../config/provide-document-builder';
import { DesignerActionsService } from '../../designer/services/designer-actions.service';
import { DesignerSchemaService } from '../../designer/services/designer-schema.service';
import { DesignerSelectionService } from '../../designer/services/designer-selection.service';
import { DesignerViewportService } from '../../designer/services/designer-viewport.service';
import { PageImportService } from '../../designer/services/page-import.service';
import { PaletteDragService } from '../../designer/services/palette-drag.service';
import { TemplateEditorService } from '../../designer/services/template-editor.service';
import { IDesignerTestOptions } from '../interfaces/designer-test-options.interface';

/**
 * The designer's services without its components, with a new blank template open (one
 * A4 portrait page). For unit tests of the services and of components inside a designer.
 */
export class DesignerTestBed {
	readonly store = new MemoryTemplateStore();

	private constructor() {}

	/** Configures `TestBed`; call it in `beforeEach` or at the start of a test. */
	static async create(options: IDesignerTestOptions = {}): Promise<DesignerTestBed> {
		const bed = new DesignerTestBed();

		TestBed.configureTestingModule({
			providers: [
				provideDocumentBuilder({ templateStore: bed.store, ...options.config }),
				TemplateEditorService,
				DesignerSchemaService,
				DesignerSelectionService,
				DesignerViewportService,
				DesignerActionsService,
				PageImportService,
				PaletteDragService,
			],
		});

		bed.schema.fields.set(options.fields ?? []);
		await bed.editor.open(null);

		return bed;
	}

	/** Draws `component` with these inputs, inside this designer. */
	async render<T>(
		component: Type<T>,
		inputs: Readonly<Record<string, unknown>> = {},
	): Promise<ComponentFixture<T>> {
		const fixture = TestBed.createComponent(component);

		for (const [name, value] of Object.entries(inputs)) {
			fixture.componentRef.setInput(name, value);
		}

		await fixture.whenStable();

		return fixture;
	}

	get editor(): TemplateEditorService {
		return TestBed.inject(TemplateEditorService);
	}

	get actions(): DesignerActionsService {
		return TestBed.inject(DesignerActionsService);
	}

	get selection(): DesignerSelectionService {
		return TestBed.inject(DesignerSelectionService);
	}

	get viewport(): DesignerViewportService {
		return TestBed.inject(DesignerViewportService);
	}

	get schema(): DesignerSchemaService {
		return TestBed.inject(DesignerSchemaService);
	}

	get drag(): PaletteDragService {
		return TestBed.inject(PaletteDragService);
	}

	get pageImport(): PageImportService {
		return TestBed.inject(PageImportService);
	}

	/** The open template. */
	get template(): DocumentTemplate {
		const template = this.editor.template();

		if (!template) {
			throw new Error('Expected an open template.');
		}

		return template;
	}

	page(index = 0): DocumentPage {
		return this.template.pages[index];
	}

	/** The template as data, to compare before and after a change. */
	snapshot(): string {
		return JSON.stringify(this.template.toData());
	}
}
