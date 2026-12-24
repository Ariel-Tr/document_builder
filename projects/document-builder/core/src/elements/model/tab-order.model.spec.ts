import { SequentialIdGenerator } from '../../shared/model/sequential-id-generator.model';
import { DocumentElement } from './document-element.model';
import { ElementRegistry } from './element-registry.model';
import { TabOrder } from './tab-order.model';

describe('TabOrder', () => {
	const registry = ElementRegistry.withBuiltIns(new SequentialIdGenerator('el'));

	const at = (
		type: string,
		x: number,
		y: number,
		tabOrder: number | null = null,
	): DocumentElement =>
		registry.create(type, {
			box: { x, y, width: 10, height: 5 },
			tabOrder,
			props: { source: 'filler', editable: true },
		});

	it('reads rows top to bottom and each row from the left', () => {
		const right = at('text', 60, 10);
		const left = at('text', 10, 10.5);
		const below = at('text', 5, 40);

		expect(TabOrder.readingOrder([below, right, left])).toEqual([left, right, below]);
	});

	it('puts numbered fillable elements first and skips elements the filler cannot change', () => {
		const first = at('boundField', 70, 70, 1);
		const second = at('signature', 10, 80, 2);
		const top = at('date', 10, 10);
		const label = at('text', 5, 5);

		expect(TabOrder.sequence([label, top, second, first])).toEqual([first, second, top]);
	});

	it('takes the elements a caller includes, in the same order', () => {
		const numbered = at('boundField', 70, 70, 1);
		const date = at('date', 10, 30);
		const note = at('text', 60, 10);
		const label = at('text', 5, 5);
		const includes = (element: DocumentElement): boolean =>
			element.isFillable() || element === note;

		expect(TabOrder.sequence([label, date, note, numbered], includes)).toEqual([
			numbered,
			note,
			date,
		]);
	});
});
