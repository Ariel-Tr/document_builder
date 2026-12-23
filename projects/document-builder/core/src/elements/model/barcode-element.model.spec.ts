import { BindingResolver } from '../../binding/model/binding-resolver.model';
import { ValueFormatter } from '../../binding/model/value-formatter.model';
import { SequentialIdGenerator } from '../../shared/model/sequential-id-generator.model';
import { JsonObject } from '../../shared/types/json-object.type';
import { IValueContext } from '../interfaces/value-context.interface';
import { ElementRegistry } from './element-registry.model';
import { BarcodeElement } from './barcode-element.model';

const TYPE = 'barcode';
const registry = ElementRegistry.withBuiltIns(new SequentialIdGenerator('el'));

function context(data: JsonObject): IValueContext {
	return { resolver: new BindingResolver(data), formatter: new ValueFormatter('en-GB') };
}

function create(props: Readonly<Record<string, unknown>> = {}): BarcodeElement {
	const element = registry.create(TYPE, { props });

	if (!(element instanceof BarcodeElement)) {
		throw new Error(`Expected a ${TYPE} element.`);
	}

	return element;
}

function visibleKeys(props: Readonly<Record<string, unknown>>): string[] {
	const element = create(props);

	return element.schema.visible(element.props).map((descriptor) => descriptor.key);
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

describe('BarcodeElement', () => {
	it('encodes fixed text or a data value', () => {
		const fixed = create({ value: 'HELLO' });
		const bound = create({
			source: 'data',
			path: 'ref',
			format: 'code128',
		});

		expect(fixed.content(context(data))).toBe('HELLO');
		expect(bound.content(context(data))).toBe('INV-42');
		expect(bound.boundPaths()).toEqual(['ref']);
	});

	it('hides properties that do not apply', () => {
		expect(visibleKeys({ format: 'code128' })).toContain('showText');
		expect(visibleKeys({ format: 'code128' })).not.toContain('errorCorrection');
	});
});
