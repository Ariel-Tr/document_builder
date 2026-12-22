import { BindingResolver } from '../../binding/model/binding-resolver.model';
import { ValueFormatter } from '../../binding/model/value-formatter.model';
import { SequentialIdGenerator } from '../../shared/model/sequential-id-generator.model';
import { JsonObject } from '../../shared/types/json-object.type';
import { IValueContext } from '../interfaces/value-context.interface';
import { ElementRegistry } from './element-registry.model';
import { ImageElement } from './image-element.model';

const TYPE = 'image';
const registry = ElementRegistry.withBuiltIns(new SequentialIdGenerator('el'));

function context(data: JsonObject): IValueContext {
	return { resolver: new BindingResolver(data), formatter: new ValueFormatter('en-GB') };
}

function create(props: Readonly<Record<string, unknown>> = {}): ImageElement {
	const element = registry.create(TYPE, { props });

	if (!(element instanceof ImageElement)) {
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

describe('ImageElement', () => {
	it('accepts safe URLs from data only', () => {
		const fromData = create({ source: 'data', path: 'logo' });
		const unsafe = create({ source: 'data', path: 'script' });
		const fixed = create({ source: 'static', assetId: 'asset-1' });
		const upload = create({ source: 'filler' });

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

	it('hides properties that do not apply', () => {
		expect(visibleKeys({ source: 'static' })).toContain('assetId');
		expect(visibleKeys({ source: 'static' })).not.toContain('path');
		expect(visibleKeys({ source: 'data' })).toContain('path');
		expect(visibleKeys({ source: 'filler' })).toContain('maxSizeKb');
	});
});
