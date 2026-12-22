import { TestBed } from '@angular/core/testing';
import { DOCUMENT_BUILDER_CONFIG } from './data/document-builder-config.data';
import { provideDocumentBuilder } from './provide-document-builder';

describe('provideDocumentBuilder', () => {
	it("makes the host's configuration available to the plugin", () => {
		const config = { pageLimit: 3, uploads: { maxSizeMb: 2 } };
		TestBed.configureTestingModule({ providers: [provideDocumentBuilder(config)] });

		expect(TestBed.inject(DOCUMENT_BUILDER_CONFIG)).toBe(config);
	});

	it('works without configuration', () => {
		TestBed.configureTestingModule({ providers: [provideDocumentBuilder()] });

		expect(TestBed.inject(DOCUMENT_BUILDER_CONFIG)).toEqual({});
	});
});
