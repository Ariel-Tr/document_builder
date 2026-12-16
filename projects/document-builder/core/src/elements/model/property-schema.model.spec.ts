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
});
