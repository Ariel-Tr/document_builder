import { Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
	DocumentElement,
	DocumentPage,
	DocumentTemplate,
	FilledDocument,
	IElementInit,
	ITemplateInit,
	MemoryDocumentStore,
	MemoryTemplateStore,
} from 'document-builder/core';
import { provideDocumentBuilder } from '../../config/provide-document-builder';
import { ElementCatalogService } from '../../elements/services/element-catalog.service';
import { SIGNATURE_TARGET_FACTORY } from '../../filler/data/signature-target-factory.data';
import { IFillerRequest } from '../../filler/interfaces/filler-request.interface';
import { FillerImageService } from '../../filler/services/filler-image.service';
import { FillerInputService } from '../../filler/services/filler-input.service';
import { FillerOverlayService } from '../../filler/services/filler-overlay.service';
import { FillerSessionService } from '../../filler/services/filler-session.service';
import { FillerViewportService } from '../../filler/services/filler-viewport.service';
import { SigningService } from '../../filler/services/signing.service';
import { IFillerTestOptions } from '../interfaces/filler-test-options.interface';
import { BrowserStubs } from './browser-stubs.model';
import { TestAssetStore } from './test-asset-store.model';
import { TestSignatureTarget } from './test-signature-target.model';

/**
 * The filler's services without its components, with in-memory template, document and
 * asset stores, and the browser stubs jsdom needs. Save a template with `saveTemplate()`, then `open()` a document of it.
 */
export class FillerTestBed {
	static readonly TEMPLATE_ID = 'tpl';

	readonly templates = new MemoryTemplateStore();
	readonly documents = new MemoryDocumentStore();
	readonly assets = new TestAssetStore();

	private constructor() {}

	/** Configures `TestBed`; call it in `beforeEach` or at the start of a test. */
	static create(options: IFillerTestOptions = {}): FillerTestBed {
		const bed = new FillerTestBed();

		BrowserStubs.install();
		// Vitest's own object URLs can't read jsdom blobs, so uploads would fail.
		URL.createObjectURL = (): string => 'blob:test';
		TestBed.configureTestingModule({
			providers: [
				provideDocumentBuilder({
					templateStore: bed.templates,
					documentStore: bed.documents,
					assetStore: bed.assets,
					...options.config,
				}),
				FillerSessionService,
				FillerViewportService,
				FillerOverlayService,
				FillerInputService,
				FillerImageService,
				SigningService,
				{
					provide: SIGNATURE_TARGET_FACTORY,
					useValue: options.signatureTarget ?? (() => new TestSignatureTarget()),
				},
			],
		});

		return bed;
	}

	/** A new element of a built-in type. */
	element(type: string, init: IElementInit = {}): DocumentElement {
		return TestBed.inject(ElementCatalogService).registry.create(type, init);
	}

	/** Saves a template with `elements` on one A4 page, as the next version of `tpl`. */
	async saveTemplate(
		elements: readonly DocumentElement[],
		init: Partial<ITemplateInit> = {},
	): Promise<void> {
		const template = new DocumentTemplate({
			id: FillerTestBed.TEMPLATE_ID,
			name: 'Contract',
			pages: [new DocumentPage({ id: 'p-1', elements })],
			...init,
		});

		await this.templates.save(
			TestBed.inject(ElementCatalogService).serializer.toData(template),
		);
	}

	/** Opens a new document of `tpl`, or what `request` names instead. */
	async open(request: Partial<IFillerRequest> = {}): Promise<void> {
		await this.session.open({
			templateId: FillerTestBed.TEMPLATE_ID,
			data: {},
			documentId: null,
			document: null,
			...request,
		});
	}

	/** Draws `component` with these inputs, inside this filler. */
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

	get session(): FillerSessionService {
		return TestBed.inject(FillerSessionService);
	}

	get viewport(): FillerViewportService {
		return TestBed.inject(FillerViewportService);
	}

	get overlay(): FillerOverlayService {
		return TestBed.inject(FillerOverlayService);
	}

	get inputs(): FillerInputService {
		return TestBed.inject(FillerInputService);
	}

	get images(): FillerImageService {
		return TestBed.inject(FillerImageService);
	}

	get signing(): SigningService {
		return TestBed.inject(SigningService);
	}

	/** The open document. */
	get document(): FilledDocument {
		const document = this.session.document();

		if (!document) {
			throw new Error('Expected an open document.');
		}

		return document;
	}

	/** An element of the open template. */
	find(id: string): DocumentElement {
		const element = this.session
			.template()
			?.elements()
			.find((item) => item.id === id);

		if (!element) {
			throw new Error(`Expected element "${id}" in the open template.`);
		}

		return element;
	}
}
