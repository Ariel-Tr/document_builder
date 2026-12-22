import { BindingResolver } from '../../binding/model/binding-resolver.model';
import { ValueFormatter } from '../../binding/model/value-formatter.model';
import { SequentialIdGenerator } from '../../shared/model/sequential-id-generator.model';
import { JsonObject } from '../../shared/types/json-object.type';
import { IValueContext } from '../interfaces/value-context.interface';
import { ElementRegistry } from './element-registry.model';
import { TextElement } from './text-element.model';

const TYPE = 'text';
const registry = ElementRegistry.withBuiltIns(new SequentialIdGenerator('el'));

function context(data: JsonObject): IValueContext {
	return { resolver: new BindingResolver(data), formatter: new ValueFormatter('en-GB') };
}

function create(props: Readonly<Record<string, unknown>> = {}): TextElement {
	const element = registry.create(TYPE, { props });

	if (!(element instanceof TextElement)) {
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

describe('TextElement', () => {
	it('fills tokens and reports the paths it reads', () => {
		const text = create({ text: 'Hi {{client.name}}, total {{total}}' });

		expect(text.displayText(context(data))).toBe('Hi Ada, total 1234.5');
		expect(text.boundPaths()).toEqual(['client.name', 'total']);
		expect(text.isFillable()).toBe(false);
		expect(text.textStyle).toMatchObject({
			fontFamily: 'sans',
			fontSize: 11,
			borderStyle: 'none',
		});
	});

	it('hides properties that do not apply', () => {
		expect(visibleKeys({ borderStyle: 'none' })).not.toContain('borderColor');
		expect(visibleKeys({ borderStyle: 'dashed' })).toContain('borderWidth');
	});
});
