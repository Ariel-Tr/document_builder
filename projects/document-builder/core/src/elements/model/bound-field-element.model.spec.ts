import { BindingResolver } from '../../binding/model/binding-resolver.model';
import { ValueFormatter } from '../../binding/model/value-formatter.model';
import { SequentialIdGenerator } from '../../shared/model/sequential-id-generator.model';
import { JsonObject } from '../../shared/types/json-object.type';
import { IValueContext } from '../interfaces/value-context.interface';
import { ElementRegistry } from './element-registry.model';
import { BoundFieldElement } from './bound-field-element.model';

const TYPE = 'boundField';
const registry = ElementRegistry.withBuiltIns(new SequentialIdGenerator('el'));

function context(data: JsonObject): IValueContext {
	return { resolver: new BindingResolver(data), formatter: new ValueFormatter('en-GB') };
}

function create(props: Readonly<Record<string, unknown>> = {}): BoundFieldElement {
	const element = registry.create(TYPE, { props });

	if (!(element instanceof BoundFieldElement)) {
		throw new Error(`Expected a ${TYPE} element.`);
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

describe('BoundFieldElement', () => {
	it('formats values with prefix, suffix and placeholder', () => {
		const field = create({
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
	it('formats numeric strings and keeps text as text', () => {
		const number = create({
			path: 'totalText',
			format: 'number',
			decimals: 2,
		});
		const text = create({
			path: 'client.name',
			format: 'number',
		});

		expect(number.displayValue(context(data)).text).toBe('99.50');
		expect(text.displayValue(context(data)).text).toBe('Ada');
	});
	it('takes the filler text when editable, and then counts as filled', () => {
		const field = create({ path: 'missing', editable: true });

		expect(field.inputKind()).toBe('text');
		expect(field.displayValue(context(data), 'Typed').text).toBe('Typed');
		expect(field.hasValue(null, context(data))).toBe(false);
		expect(field.hasValue({ kind: 'text', value: 'Typed' }, context(data))).toBe(true);
		expect(field.hasValue({ kind: 'text', value: '' }, context(data))).toBe(false);
	});
});
