import { BindingResolver } from '../../binding/model/binding-resolver.model';
import { ValueFormatter } from '../../binding/model/value-formatter.model';
import { SequentialIdGenerator } from '../../shared/model/sequential-id-generator.model';
import { JsonObject } from '../../shared/types/json-object.type';
import { IValueContext } from '../interfaces/value-context.interface';
import { ElementRegistry } from './element-registry.model';
import { WatermarkElement } from './watermark-element.model';

const TYPE = 'watermark';
const registry = ElementRegistry.withBuiltIns(new SequentialIdGenerator('el'));

function context(data: JsonObject): IValueContext {
	return { resolver: new BindingResolver(data), formatter: new ValueFormatter('en-GB') };
}

function create(props: Readonly<Record<string, unknown>> = {}): WatermarkElement {
	const element = registry.create(TYPE, { props });

	if (!(element instanceof WatermarkElement)) {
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

describe('WatermarkElement', () => {
	it('applies to every page or only chosen ones', () => {
		const everywhere = create({
			text: 'DRAFT for {{client.name}}',
		});
		const chosen = create({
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
		expect(visibleKeys({ content: 'image' })).not.toContain('fontSize');
	});
});
