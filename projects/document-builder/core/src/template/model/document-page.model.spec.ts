import { ElementRegistry } from '../../elements/model/element-registry.model';
import { SequentialIdGenerator } from '../../shared/model/sequential-id-generator.model';
import { DocumentPage } from './document-page.model';
import { DuplicateIdError } from './duplicate-id-error.model';

describe('DocumentPage', () => {
	const registry = ElementRegistry.withBuiltIns(new SequentialIdGenerator('el'));

	it('gives page sizes in millimetres for each format and orientation', () => {
		expect(new DocumentPage({ id: 'p' }).dimensions).toEqual({ widthMm: 210, heightMm: 297 });
		expect(
			new DocumentPage({ id: 'p', format: 'a4', orientation: 'landscape' }).dimensions,
		).toEqual({
			widthMm: 297,
			heightMm: 210,
		});
		expect(new DocumentPage({ id: 'p', format: 'letter' }).dimensions).toEqual({
			widthMm: 215.9,
			heightMm: 279.4,
		});
		expect(
			new DocumentPage({
				id: 'p',
				format: 'custom',
				customSize: { widthMm: 100, heightMm: 50 },
			}).dimensions,
		).toEqual({ widthMm: 100, heightMm: 50 });
	});

	it('falls back to A4 when a custom size is missing or invalid', () => {
		const page = new DocumentPage({
			id: 'p',
			format: 'custom',
			customSize: { widthMm: 0, heightMm: 50 },
		});

		expect(page.format).toBe('a4');
		expect(page.customSize).toBeNull();
	});

	it('keeps elements in paint order and moves them', () => {
		const [a, b, c] = ['a', 'b', 'c'].map((id) => registry.create('rectangle', { id }));
		const page = new DocumentPage({ id: 'p', elements: [a, b] });

		page.insertElement(c, 0);
		expect(page.elements.map((element) => element.id)).toEqual(['c', 'a', 'b']);

		expect(page.moveElement('c', 99)).toBe(0);
		expect(page.elements.map((element) => element.id)).toEqual(['a', 'b', 'c']);

		expect(page.removeElement('a')).toEqual({ element: a, index: 0 });
		expect(page.removeElement('a')).toBeUndefined();
		expect(page.moveElement('a', 0)).toBe(-1);
	});

	it('refuses a second element with the same ID', () => {
		const page = new DocumentPage({
			id: 'p',
			elements: [registry.create('line', { id: 'x' })],
		});

		expect(() => page.insertElement(registry.create('line', { id: 'x' }))).toThrow(
			DuplicateIdError,
		);
	});
});
