import { ElementProps } from '../types/element-props.type';
import { PropertySchema } from './property-schema.model';

describe('PropertySchema', () => {
	const schema = new PropertySchema<ElementProps>([
		{
			key: 'size',
			labelKey: 'p.size',
			group: 'text',
			editor: 'number',
			min: 4,
			max: 72,
			defaultValue: 11,
		},
		{ key: 'bold', labelKey: 'p.bold', group: 'text', editor: 'toggle', defaultValue: false },
		{
			key: 'fill',
			labelKey: 'p.fill',
			group: 'appearance',
			editor: 'color',
			nullable: true,
			defaultValue: null,
		},
		{
			key: 'ink',
			labelKey: 'p.ink',
			group: 'appearance',
			editor: 'color',
			defaultValue: '#222831',
		},
		{
			key: 'align',
			labelKey: 'p.align',
			group: 'text',
			editor: 'select',
			options: ['start', 'end'],
			defaultValue: 'start',
		},
		{ key: 'pages', labelKey: 'p.pages', group: 'layout', editor: 'pages', defaultValue: [] },
		{ key: 'text', labelKey: 'p.text', group: 'content', editor: 'text', defaultValue: '' },
	]);

	it('gives defaults for every key', () => {
		expect(schema.defaults()).toEqual({
			size: 11,
			bold: false,
			fill: null,
			ink: '#222831',
			align: 'start',
			pages: [],
			text: '',
		});
	});

	it('cleans untrusted values and drops unknown keys', () => {
		expect(
			schema.sanitise({
				size: 500,
				bold: 'yes',
				fill: '#ABCDEF',
				ink: 'red',
				align: 'middle',
				pages: ['p-1', 2, 'p-3'],
				text: 42,
				extra: 'ignored',
			}),
		).toEqual({
			size: 72,
			bold: false,
			fill: '#abcdef',
			ink: '#222831',
			align: 'start',
			pages: ['p-1', 'p-3'],
			text: '',
		});
	});

	it('allows null only where the property is nullable', () => {
		expect(schema.sanitise({ fill: null, ink: null })).toMatchObject({
			fill: null,
			ink: '#222831',
		});
	});

	it('merges patches, ignoring undefined values', () => {
		const merged = schema.merge(schema.defaults(), { size: 2, text: 'Hi', bold: undefined });

		expect(merged).toMatchObject({ size: 4, text: 'Hi', bold: false });
	});

	it('refuses to describe a key twice', () => {
		expect(
			() =>
				new PropertySchema([
					{ key: 'a', labelKey: 'a', group: 'text', editor: 'text', defaultValue: '' },
					{ key: 'a', labelKey: 'a', group: 'text', editor: 'text', defaultValue: '' },
				]),
		).toThrow('described twice');
	});

	it('shows a property only while its condition holds', () => {
		const conditional = new PropertySchema<ElementProps>([
			{
				key: 'source',
				labelKey: 'source',
				group: 'content',
				editor: 'select',
				options: ['static', 'data'],
				defaultValue: 'static',
			},
			{
				key: 'path',
				labelKey: 'path',
				group: 'binding',
				editor: 'binding',
				defaultValue: '',
				visibleWhen: { key: 'source', values: ['data'] },
			},
		]);

		const keys = (props: ElementProps): string[] =>
			conditional.visible(props).map((descriptor) => descriptor.key);

		expect(keys(conditional.defaults())).toEqual(['source']);
		expect(keys({ source: 'data', path: '' })).toEqual(['source', 'path']);
	});

	it('gives a property its shown value when a change shows it at its default', () => {
		const bordered = new PropertySchema<ElementProps>([
			{
				key: 'style',
				labelKey: 'style',
				group: 'appearance',
				editor: 'select',
				options: ['none', 'solid', 'dashed'],
				defaultValue: 'none',
			},
			{
				key: 'width',
				labelKey: 'width',
				group: 'appearance',
				editor: 'number',
				defaultValue: 0,
				shownValue: 1,
				visibleWhen: { key: 'style', values: ['solid', 'dashed'] },
			},
		]);
		const none = bordered.defaults();
		const solid = bordered.merge(none, { style: 'solid' });

		expect(bordered.withShownValues(none, { style: 'solid' })).toEqual({
			style: 'solid',
			width: 1,
		});
		// The patch sets the width itself.
		expect(bordered.withShownValues(none, { style: 'solid', width: 3 })).toEqual({
			style: 'solid',
			width: 3,
		});
		// Already shown: a width of 0 was chosen on purpose.
		expect(bordered.withShownValues(solid, { style: 'dashed' })).toEqual({ style: 'dashed' });
		// Not at its default: the earlier width stays.
		expect(bordered.withShownValues({ style: 'none', width: 2 }, { style: 'solid' })).toEqual({
			style: 'solid',
		});
		// Still hidden.
		expect(bordered.withShownValues(none, { style: 'none' })).toEqual({ style: 'none' });
	});

	it('refuses a condition on a property it does not describe', () => {
		expect(
			() =>
				new PropertySchema([
					{
						key: 'a',
						labelKey: 'a',
						group: 'text',
						editor: 'text',
						defaultValue: '',
						visibleWhen: { key: 'missing', values: [true] },
					},
				]),
		).toThrow("isn't described");
	});
});
