import { DocumentElement } from '../../elements/model/document-element.model';
import { ElementRegistry } from '../../elements/model/element-registry.model';
import { SequentialIdGenerator } from '../../shared/model/sequential-id-generator.model';
import { UpdateElementCommand } from './update-element-command.model';

describe('UpdateElementCommand', () => {
	let element: DocumentElement;

	beforeEach(() => {
		element = ElementRegistry.withBuiltIns(new SequentialIdGenerator('id')).create('rectangle');
	});

	function move(x: number, gesture: string | null): UpdateElementCommand {
		return new UpdateElementCommand(
			element,
			{ common: { box: { ...element.common.box, x } } },
			gesture,
		);
	}

	it('changes common state and props, and restores both on undo', () => {
		const update = new UpdateElementCommand(element, {
			common: { opacity: 0.5 },
			props: { cornerRadius: 4 },
		});

		update.execute();
		expect([element.common.opacity, element.props['cornerRadius']]).toEqual([0.5, 4]);

		update.undo();
		expect([element.common.opacity, element.props['cornerRadius']]).toEqual([1, 0]);
		expect(update.labelKey).toBe('command.updateElement');
	});

	it('merges changes of one gesture on one element, undoing to where it started', () => {
		const first = move(11, 'drag');
		const second = move(12, 'drag');

		first.execute();
		second.execute();

		expect(first.canMerge(second)).toBe(true);

		first.merge(second);
		first.undo();

		expect(element.common.box.x).toBe(10);

		first.execute();

		expect(element.common.box.x).toBe(12);
	});

	it('keeps changes without a gesture, of other gestures or other elements apart', () => {
		const other = ElementRegistry.withBuiltIns(new SequentialIdGenerator('x')).create(
			'rectangle',
		);

		expect(move(11, null).canMerge(move(12, null))).toBe(false);
		expect(move(11, 'drag').canMerge(move(12, 'other'))).toBe(false);
		expect(
			move(11, 'drag').canMerge(new UpdateElementCommand(other, { common: {} }, 'drag')),
		).toBe(false);
	});
});
