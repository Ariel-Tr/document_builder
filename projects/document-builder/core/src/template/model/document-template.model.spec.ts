import { ElementRegistry } from '../../elements/model/element-registry.model';
import { WatermarkElement } from '../../elements/model/watermark-element.model';
import { SequentialIdGenerator } from '../../shared/model/sequential-id-generator.model';
import { DocumentPage } from './document-page.model';
import { DocumentTemplate } from './document-template.model';
import { DuplicateIdError } from './duplicate-id-error.model';
import { LastPageError } from './last-page-error.model';
import { PageLimitExceededError } from './page-limit-exceeded-error.model';

describe('DocumentTemplate', () => {
	const ids = new SequentialIdGenerator('id');
	const registry = ElementRegistry.withBuiltIns(ids);

	function watermark(
		props: Readonly<Record<string, unknown>> = {},
		id?: string,
	): WatermarkElement {
		const element = registry.create('watermark', { id, props });

		if (!(element instanceof WatermarkElement)) {
			throw new Error('Expected a watermark.');
		}

		return element;
	}

	it('starts blank with one A4 page and no saved version', () => {
		const template = DocumentTemplate.blank(ids, 'Invoice');

		expect(template.name).toBe('Invoice');
		expect(template.version).toBe(0);
		expect(template.pages).toHaveLength(1);
		expect(template.pages[0].format).toBe('a4');
	});

	it('needs at least one page', () => {
		expect(() => new DocumentTemplate({ id: 't', name: '', pages: [] })).toThrow(LastPageError);

		const template = DocumentTemplate.blank(ids);

		expect(() => template.removePage(template.pages[0].id)).toThrow(LastPageError);
	});

	it('uses the lower of the host limit and its own limit', () => {
		const template = DocumentTemplate.blank(ids);

		expect(template.effectivePageLimit(null)).toBeNull();
		expect(template.effectivePageLimit(5)).toBe(5);

		template.setPageLimit(2);

		expect(template.effectivePageLimit(5)).toBe(2);
		expect(template.effectivePageLimit(1)).toBe(1);
		expect(template.canAddPages(1, null)).toBe(true);
		expect(template.canAddPages(2, null)).toBe(false);
	});

	it('refuses pages over the limit and invalid limits', () => {
		const template = DocumentTemplate.blank(ids);

		template.insertPage(new DocumentPage({ id: 'p-2' }), 1, 2);

		expect(() => template.insertPage(new DocumentPage({ id: 'p-3' }), 2, 2)).toThrow(
			PageLimitExceededError,
		);
		expect(() => template.setPageLimit(0)).toThrow(RangeError);
		expect(() => template.setPageLimit(1.5)).toThrow(RangeError);
	});

	it('still opens a stored template that is over its own limit', () => {
		const pages = [new DocumentPage({ id: 'a' }), new DocumentPage({ id: 'b' })];

		expect(new DocumentTemplate({ id: 't', name: '', pages, pageLimit: 1 }).pages).toHaveLength(
			2,
		);
	});

	it('finds, moves and removes pages', () => {
		const template = new DocumentTemplate({
			id: 't',
			name: '',
			pages: ['a', 'b', 'c'].map((id) => new DocumentPage({ id })),
		});

		expect(template.movePage('a', 2)).toBe(0);
		expect(template.pages.map((page) => page.id)).toEqual(['b', 'c', 'a']);
		expect(template.removePage('c')).toMatchObject({ index: 1 });
		expect(template.removePage('missing')).toBeUndefined();
		expect(template.movePage('missing', 0)).toBe(-1);
	});

	it('keeps element and watermark IDs unique across the template', () => {
		const template = new DocumentTemplate({
			id: 't',
			name: '',
			pages: [new DocumentPage({ id: 'a' }), new DocumentPage({ id: 'b' })],
		});
		const element = registry.create('text', { id: 'x' });

		template.insertElement('a', element);

		expect(() => template.insertElement('b', registry.create('text', { id: 'x' }))).toThrow(
			DuplicateIdError,
		);
		expect(() => template.insertWatermark(watermark({}, 'x'))).toThrow(DuplicateIdError);
		expect(() =>
			template.insertPage(
				new DocumentPage({ id: 'c', elements: [registry.create('line', { id: 'x' })] }),
			),
		).toThrow(DuplicateIdError);
		expect(() => template.insertElement('missing', registry.create('text'))).toThrow(
			RangeError,
		);
		expect(template.findElement('x')).toMatchObject({ element, index: 0 });
		expect(template.findElement('x')?.page.id).toBe('a');
	});

	it('lists watermarks per page and every bound path', () => {
		const template = DocumentTemplate.blank(ids);
		const pageId = template.pages[0].id;

		template.insertElement(
			pageId,
			registry.create('text', { props: { text: '{{client.name}} {{total}}' } }),
		);
		template.insertElement(pageId, registry.create('boundField', { props: { path: 'total' } }));
		template.insertWatermark(watermark({ text: '{{status}}' }));
		template.insertWatermark(watermark({ pageScope: 'selected', pageIds: ['other'] }));

		expect(template.watermarksFor(pageId)).toHaveLength(1);
		expect(template.boundPaths()).toEqual(['client.name', 'total', 'status']);
		expect(template.elements()).toHaveLength(2);
	});
});
