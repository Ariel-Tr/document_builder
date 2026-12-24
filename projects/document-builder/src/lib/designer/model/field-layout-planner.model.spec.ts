import { IFieldDefinition } from 'document-builder/core';
import { FieldLayoutPlanner } from './field-layout-planner.model';
import { PageGeometry } from '../../shared/model/page-geometry.model';

describe('FieldLayoutPlanner', () => {
	const field = (path: string, type: IFieldDefinition['type'] = 'text'): IFieldDefinition => ({
		path,
		label: path,
		type,
	});
	const planner = new FieldLayoutPlanner(new PageGeometry(210, 100));

	it('places label and value side by side, one row per field', () => {
		const [first, second] = planner.plan([field('a'), field('b')], null);

		expect(first.label).toEqual({ x: 15, y: 15, width: 63, height: 8 });
		expect(first.value).toEqual({ x: 82, y: 15, width: 113, height: 8 });
		expect(second.value.y).toBe(26);
		expect(second.page).toBe(0);
	});

	it('starts below the lowest element and moves to a new page when full', () => {
		const plan = planner.plan([field('a'), field('photo', 'imageUrl'), field('b')], 50);

		expect(plan.map((placement) => [placement.page, placement.value.y])).toEqual([
			[0, 56],
			[1, 15],
			[1, 48],
		]);
		expect(plan[1].value.height).toBe(30);
	});
});
