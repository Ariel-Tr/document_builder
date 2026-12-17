import { BindingResolver } from '../../binding/model/binding-resolver.model';
import { ValueFormatter } from '../../binding/model/value-formatter.model';
import { SequentialIdGenerator } from '../../shared/model/sequential-id-generator.model';
import { JsonObject } from '../../shared/types/json-object.type';
import { IValueContext } from '../interfaces/value-context.interface';
import { BarcodeElement } from './barcode-element.model';
import { BoundFieldElement } from './bound-field-element.model';
import { DateElement } from './date-element.model';
import { DocumentElement } from './document-element.model';
import { ElementRegistry } from './element-registry.model';
import { ImageElement } from './image-element.model';
import { SignatureElement } from './signature-element.model';
import { TextElement } from './text-element.model';
import { WatermarkElement } from './watermark-element.model';

const registry = ElementRegistry.withBuiltIns(new SequentialIdGenerator('el'));

function context(data: JsonObject): IValueContext {
	return { resolver: new BindingResolver(data), formatter: new ValueFormatter('en-GB') };
}

function create<E extends DocumentElement>(
	type: string,
	kind: abstract new (...args: never[]) => E,
	props: Readonly<Record<string, unknown>> = {},
): E {
	const element = registry.create(type, { props });

	if (!(element instanceof kind)) {
		throw new Error(`Expected a ${kind.name}.`);
	}

	return element;
}

const data = {
	client: { name: 'Ada' },
	total: 1234.5,
	totalText: '99.5',
	due: '2026-03-01',
	logo: 'https://example.com/logo.png',
	script: 'javascript:alert(1)',
	ref: 'INV-42',
};

describe('built-in elements', () => {
	it('text fills tokens and reports the paths it reads', () => {
		const text = create('text', TextElement, { text: 'Hi {{client.name}}, total {{total}}' });

		expect(text.displayText(context(data))).toBe('Hi Ada, total 1234.5');
		expect(text.boundPaths()).toEqual(['client.name', 'total']);
		expect(text.isFillable()).toBe(false);
		expect(text.textStyle).toMatchObject({
			fontFamily: 'sans',
			fontSize: 11,
			borderStyle: 'none',
		});
	});

	it('bound field formats values with prefix, suffix and placeholder', () => {
		const field = create('boundField', BoundFieldElement, {
			path: 'total',
			format: 'currency',
			currency: 'GBP',
			prefix: 'Total: ',
			suffix: '!',
			placeholder: '—',
		});

		expect(field.displayValue(context(data))).toEqual({
			text: 'Total: £1,234.50!',
			isPlaceholder: false,
		});
		expect(field.displayValue(context({}))).toEqual({ text: '—', isPlaceholder: true });
		expect(field.boundPaths()).toEqual(['total']);
		expect(field.inputKind()).toBeNull();
	});

	it('bound field formats numeric strings and keeps text as text', () => {
		const number = create('boundField', BoundFieldElement, {
			path: 'totalText',
			format: 'number',
			decimals: 2,
		});
		const text = create('boundField', BoundFieldElement, {
			path: 'client.name',
			format: 'number',
		});

		expect(number.displayValue(context(data)).text).toBe('99.50');
		expect(text.displayValue(context(data)).text).toBe('Ada');
	});

	it('editable bound field takes the filler text and counts as filled', () => {
		const field = create('boundField', BoundFieldElement, { path: 'missing', editable: true });

		expect(field.inputKind()).toBe('text');
		expect(field.displayValue(context(data), 'Typed').text).toBe('Typed');
		expect(field.hasValue(null, context(data))).toBe(false);
		expect(field.hasValue({ kind: 'text', value: 'Typed' }, context(data))).toBe(true);
		expect(field.hasValue({ kind: 'text', value: '' }, context(data))).toBe(false);
	});

	it('date reads data or filler input and shows the format as placeholder', () => {
		const fromData = create('date', DateElement, {
			source: 'data',
			path: 'due',
			format: 'd MMMM yyyy',
		});
		const fromFiller = create('date', DateElement, { source: 'filler' });

		expect(fromData.displayValue(context(data)).text).toBe('1 March 2026');
		expect(fromData.inputKind()).toBeNull();
		expect(fromFiller.inputKind()).toBe('date');
		expect(fromFiller.displayValue(context(data))).toEqual({
			text: 'dd/MM/yyyy',
			isPlaceholder: true,
		});
		expect(fromFiller.displayValue(context(data), '2026-12-16').text).toBe('16/12/2026');
		expect(fromFiller.hasValue({ kind: 'date', value: '2026-12-16' }, context(data))).toBe(
			true,
		);
	});

	it('image accepts safe URLs from data only', () => {
		const fromData = create('image', ImageElement, { source: 'data', path: 'logo' });
		const unsafe = create('image', ImageElement, { source: 'data', path: 'script' });
		const fixed = create('image', ImageElement, { source: 'static', assetId: 'asset-1' });
		const upload = create('image', ImageElement, { source: 'filler' });

		expect(fromData.imageSource(context(data))).toEqual({
			kind: 'url',
			url: 'https://example.com/logo.png',
		});
		expect(unsafe.imageSource(context(data))).toEqual({ kind: 'none' });
		expect(fixed.imageSource(context(data))).toEqual({ kind: 'asset', assetId: 'asset-1' });
		expect(upload.imageSource(context(data))).toEqual({ kind: 'none' });
		expect(upload.imageSource(context(data), 'up-1')).toEqual({
			kind: 'asset',
			assetId: 'up-1',
		});
		expect(upload.inputKind()).toBe('image');
	});

	it('barcode encodes fixed text or a data value', () => {
		const fixed = create('barcode', BarcodeElement, { value: 'HELLO' });
		const bound = create('barcode', BarcodeElement, {
			source: 'data',
			path: 'ref',
			format: 'code128',
		});

		expect(fixed.content(context(data))).toBe('HELLO');
		expect(bound.content(context(data))).toBe('INV-42');
		expect(bound.boundPaths()).toEqual(['ref']);
	});

	it('signature needs device confirmation only when required', () => {
		const preferred = create('signature', SignatureElement);
		const required = create('signature', SignatureElement, { confirmation: 'required' });

		expect(preferred.props.confirmation).toBe('preferred');
		expect(preferred.inputKind()).toBe('signature');
		expect(preferred.needsDeviceConfirmation()).toBe(false);
		expect(required.needsDeviceConfirmation()).toBe(true);
	});

	it('watermark applies to every page or only chosen ones', () => {
		const everywhere = create('watermark', WatermarkElement, {
			text: 'DRAFT for {{client.name}}',
		});
		const chosen = create('watermark', WatermarkElement, {
			pageScope: 'selected',
			pageIds: ['p-2'],
		});

		expect(everywhere.appliesTo('p-1')).toBe(true);
		expect(chosen.appliesTo('p-1')).toBe(false);
		expect(chosen.appliesTo('p-2')).toBe(true);
		expect(everywhere.displayText(context(data))).toBe('DRAFT for Ada');
		expect(everywhere.boundPaths()).toEqual(['client.name']);
	});

	it('hides properties that do not apply', () => {
		const visibleKeys = (type: string, props: Readonly<Record<string, unknown>>): string[] => {
			const element = registry.create(type, { props });

			return element.schema.visible(element.props).map((descriptor) => descriptor.key);
		};

		expect(visibleKeys('image', { source: 'static' })).toContain('assetId');
		expect(visibleKeys('image', { source: 'static' })).not.toContain('path');
		expect(visibleKeys('image', { source: 'data' })).toContain('path');
		expect(visibleKeys('image', { source: 'filler' })).toContain('maxSizeKb');
		expect(visibleKeys('barcode', { format: 'code128' })).toContain('showText');
		expect(visibleKeys('barcode', { format: 'code128' })).not.toContain('errorCorrection');
		expect(visibleKeys('watermark', { content: 'image' })).not.toContain('fontSize');
		expect(visibleKeys('text', { borderStyle: 'none' })).not.toContain('borderColor');
		expect(visibleKeys('text', { borderStyle: 'dashed' })).toContain('borderWidth');
	});
});
