import { BindingResolver } from '../../binding/model/binding-resolver.model';
import { ValueFormatter } from '../../binding/model/value-formatter.model';
import { SequentialIdGenerator } from '../../shared/model/sequential-id-generator.model';
import { JsonObject } from '../../shared/types/json-object.type';
import { IValueContext } from '../interfaces/value-context.interface';
import { ElementRegistry } from './element-registry.model';
import { DateElement } from './date-element.model';

const TYPE = 'date';
const registry = ElementRegistry.withBuiltIns(new SequentialIdGenerator('el'));

function context(data: JsonObject): IValueContext {
	return { resolver: new BindingResolver(data), formatter: new ValueFormatter('en-GB') };
}

function create(props: Readonly<Record<string, unknown>> = {}): DateElement {
	const element = registry.create(TYPE, { props });

	if (!(element instanceof DateElement)) {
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

describe('DateElement', () => {
	it('reads data or filler input and shows the format as placeholder', () => {
		const fromData = create({
			source: 'data',
			path: 'due',
			format: 'd MMMM yyyy',
		});
		const fromFiller = create({ source: 'filler' });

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
});
