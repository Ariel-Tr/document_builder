import { SequentialIdGenerator } from '../../shared/model/sequential-id-generator.model';
import { ElementInputKind } from '../types/element-input-kind.type';
import { ElementProps } from '../types/element-props.type';
import { DocumentElement } from './document-element.model';
import { DuplicateElementTypeError } from './duplicate-element-type-error.model';
import { ElementDefinition } from './element-definition.model';
import { ElementRegistry } from './element-registry.model';
import { PropertySchema } from './property-schema.model';
import { TextElement } from './text-element.model';
import { UnknownElementTypeError } from './unknown-element-type-error.model';
import { WatermarkElement } from './watermark-element.model';

type StampProps = ElementProps & { readonly word: string };

/** A host-defined element type, registered the same way as the built-in ones. */
class StampElement extends DocumentElement<StampProps> {
	inputKind(): ElementInputKind | null {
		return null;
	}
}

const STAMP_DEFINITION = new ElementDefinition<StampProps, StampElement>({
	type: 'stamp',
	labelKey: 'element.stamp',
	schema: new PropertySchema<StampProps>([
		{
			key: 'word',
			labelKey: 'property.word',
			group: 'content',
			editor: 'text',
			defaultValue: 'PAID',
		},
	]),
	defaultCommon: { color: '#cc0000', rotation: 350 },
	factory: (state) => new StampElement(state),
});

describe('ElementRegistry', () => {
	function registry(): ElementRegistry {
		return ElementRegistry.withBuiltIns(new SequentialIdGenerator('el'));
	}

	it('knows every built-in type, in palette order', () => {
		expect(
			registry()
				.list()
				.map((definition) => definition.type),
		).toEqual([
			'text',
			'boundField',
			'date',
			'image',
			'rectangle',
			'ellipse',
			'line',
			'barcode',
			'signature',
			'watermark',
		]);
	});

	it('creates elements with type defaults and generated IDs', () => {
		const elements = registry();
		const text = elements.create('text');
		const watermark = elements.create('watermark');

		expect(text).toBeInstanceOf(TextElement);
		expect(text.id).toBe('el-1');
		expect(text.common.box).toEqual({ x: 10, y: 10, width: 40, height: 6 });
		expect(text.props['fontFamily']).toBe('sans');
		expect(watermark).toBeInstanceOf(WatermarkElement);
		expect(watermark.common).toMatchObject({ rotation: 315, opacity: 0.12 });
		expect(elements.get('watermark').placement).toBe('watermark');
	});

	it('lets the caller override defaults and the ID', () => {
		const text = registry().create('text', { id: 'mine', opacity: 0.3, props: { text: 'Hi' } });

		expect(text.id).toBe('mine');
		expect(text.common.opacity).toBe(0.3);
		expect(text.props['text']).toBe('Hi');
	});

	it('rebuilds elements from data and duplicates them with a new ID', () => {
		const elements = registry();
		const original = elements.create('date', { props: { format: 'yyyy' } });
		const copy = elements.duplicate(original);
		const loaded = elements.fromData(original.toData());

		expect(copy.id).not.toBe(original.id);
		expect(copy.props).toEqual(original.props);
		expect(loaded.toData()).toEqual(original.toData());
	});

	it('registers host-defined types', () => {
		const elements = registry();

		elements.register(STAMP_DEFINITION);

		const stamp = elements.create('stamp');

		expect(stamp).toBeInstanceOf(StampElement);
		expect(stamp.props['word']).toBe('PAID');
		expect(stamp.common).toMatchObject({ color: '#cc0000', rotation: 350 });
	});

	it('refuses duplicate and unknown types', () => {
		const elements = registry();

		expect(() => elements.register(STAMP_DEFINITION)).not.toThrow();
		expect(() => elements.register(STAMP_DEFINITION)).toThrow(DuplicateElementTypeError);
		expect(() => elements.create('nope')).toThrow(UnknownElementTypeError);
		expect(elements.has('nope')).toBe(false);
	});

	it('refuses data of another type', () => {
		const elements = registry();
		const data = elements.create('text').toData();

		expect(() => elements.get('date').fromData(data)).toThrow('is a "text"');
	});
});
