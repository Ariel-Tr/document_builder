import { DocumentElement } from '../../elements/model/document-element.model';
import { ElementRegistry } from '../../elements/model/element-registry.model';
import { SequentialIdGenerator } from '../../shared/model/sequential-id-generator.model';
import { CompositeCommand } from './composite-command.model';
import { UpdateElementCommand } from './update-element-command.model';

describe('CompositeCommand', () => {
	let a: DocumentElement;
	let b: DocumentElement;

	beforeEach(() => {
		const registry = ElementRegistry.withBuiltIns(new SequentialIdGenerator('id'));
		a = registry.create('rectangle');
		b = registry.create('rectangle');
	});

	function rotate(degrees: number, gestures: [string, string]): CompositeCommand {
		return new CompositeCommand([
			new UpdateElementCommand(a, { common: { rotation: degrees } }, gestures[0]),
			new UpdateElementCommand(b, { common: { rotation: degrees } }, gestures[1]),
		]);
	}

	it('runs several commands as one step, undoing them in reverse', () => {
		const command = rotate(45, ['g', 'g']);

		command.execute();
		expect([a.common.rotation, b.common.rotation]).toEqual([45, 45]);

		command.undo();
		expect([a.common.rotation, b.common.rotation]).toEqual([0, 0]);
		expect(command.labelKey).toBe('command.multiple');
		expect(new CompositeCommand([], 'command.generateFromData').labelKey).toBe(
			'command.generateFromData',
		);
	});

	it('merges with a composite whose parts all merge, such as a dragged selection', () => {
		const first = rotate(10, ['drag', 'drag']);
		const second = rotate(20, ['drag', 'drag']);

		first.execute();
		second.execute();

		expect(first.canMerge(second)).toBe(true);

		first.merge(second);
		first.undo();

		expect([a.common.rotation, b.common.rotation]).toEqual([0, 0]);
	});

	it('merges nothing when only some parts belong to the gesture, or the sizes differ', () => {
		expect(rotate(10, ['drag', 'drag']).canMerge(rotate(20, ['drag', 'other']))).toBe(false);
		expect(
			rotate(10, ['drag', 'drag']).canMerge(
				new CompositeCommand([new UpdateElementCommand(a, { common: {} }, 'drag')]),
			),
		).toBe(false);
	});
});
