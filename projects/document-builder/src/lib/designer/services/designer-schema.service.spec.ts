import { DesignerTestBed } from '../../testing/model/designer-test-bed.model';

describe('DesignerSchemaService', () => {
	it("checks the host's fields and offers their example data", async () => {
		const bed = await DesignerTestBed.create({
			fields: [
				{ path: 'client.name', label: 'Name', type: 'text', example: 'Ada' },
				{ path: 'total', label: 'Total', type: 'number' },
			],
		});
		const context = bed.schema.context();

		expect(bed.schema.error()).toBeNull();
		expect(bed.schema.schema()?.has('client.name')).toBe(true);
		expect(context.resolver.resolve('client.name')).toBe('Ada');
		expect(context.resolver.resolve('total')).toBe(1234.5);
	});

	it('reports fields that are not a valid schema', async () => {
		const bed = await DesignerTestBed.create({
			fields: [
				{ path: 'a', label: 'A', type: 'text' },
				{ path: 'a', label: 'Again', type: 'text' },
			],
		});

		expect(bed.schema.schema()).toBeNull();
		expect(bed.schema.error()).toBe('designer.error.schema');
		expect(bed.schema.context().resolver.resolve('a')).toBeUndefined();
	});
});
