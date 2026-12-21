import { DataSchema } from './data-schema.model';
import { DataSchemaError } from './data-schema-error.model';

describe('DataSchema', () => {
	const schema = new DataSchema([
		{ path: 'client.name', label: 'Client name', type: 'text', example: 'Ada Lovelace' },
		{ path: 'client.address.city', label: 'City', type: 'text' },
		{ path: 'total', label: 'Total', type: 'currency' },
		{ path: 'due', label: 'Due date', type: 'date' },
		{ path: 'paid', label: 'Paid', type: 'boolean' },
		{ path: 'logo', label: 'Logo', type: 'imageUrl' },
	]);

	it('finds fields by path and type', () => {
		expect(schema.find('total')?.label).toBe('Total');
		expect(schema.has('missing')).toBe(false);
		expect(schema.ofTypes(['date', 'boolean']).map((field) => field.path)).toEqual([
			'due',
			'paid',
		]);
	});

	it('builds nested example data', () => {
		expect(schema.exampleData(new Date(2026, 11, 16))).toEqual({
			client: { name: 'Ada Lovelace', address: { city: 'City' } },
			total: 1234.5,
			due: '2026-12-16',
			paid: true,
			logo: '',
		});
	});

	it('rejects invalid, duplicate and overlapping paths', () => {
		expect(() => new DataSchema([{ path: 'a b', label: 'A', type: 'text' }])).toThrow(
			DataSchemaError,
		);
		expect(
			() =>
				new DataSchema([
					{ path: 'a', label: 'A', type: 'text' },
					{ path: 'a', label: 'A again', type: 'text' },
				]),
		).toThrow(DataSchemaError);
		expect(
			() =>
				new DataSchema([
					{ path: 'client', label: 'Client', type: 'text' },
					{ path: 'client.name', label: 'Name', type: 'text' },
				]),
		).toThrow(DataSchemaError);
	});

	it('accepts a currency code and rejects anything else', () => {
		const field = { path: 'total', label: 'Total', type: 'currency' } as const;

		expect(new DataSchema([{ ...field, currency: 'EUR' }]).find('total')?.currency).toBe('EUR');
		expect(() => new DataSchema([{ ...field, currency: 'euro' }])).toThrow(DataSchemaError);
		expect(() => new DataSchema([{ ...field, currency: 'EU' }])).toThrow(DataSchemaError);
	});

	it('allows fields that merely share a prefix', () => {
		expect(
			() =>
				new DataSchema([
					{ path: 'client', label: 'Client', type: 'text' },
					{ path: 'clientName', label: 'Name', type: 'text' },
				]),
		).not.toThrow();
	});
});
