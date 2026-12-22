import { ElementRegistry } from '../../elements/model/element-registry.model';
import { SequentialIdGenerator } from '../../shared/model/sequential-id-generator.model';
import { CommandHistory } from './command-history.model';
import { Command } from './command.model';
import { UpdateElementCommand } from './update-element-command.model';

class AppendCommand extends Command {
	readonly labelKey = 'command.append';

	constructor(
		private readonly log: string[],
		private readonly item: string,
	) {
		super();
	}

	execute(): void {
		this.log.push(this.item);
	}

	undo(): void {
		this.log.pop();
	}
}

describe('CommandHistory', () => {
	it('executes, undoes and redoes', () => {
		const log: string[] = [];
		const history = new CommandHistory();

		history.execute(new AppendCommand(log, 'a'));
		history.seal();
		history.execute(new AppendCommand(log, 'b'));

		expect(log).toEqual(['a', 'b']);
		expect(history.undoLabelKey).toBe('command.append');
		expect(history.undo()).toBe(true);
		expect(log).toEqual(['a']);
		expect(history.canRedo).toBe(true);
		expect(history.redo()).toBe(true);
		expect(log).toEqual(['a', 'b']);
		expect(history.redo()).toBe(false);
	});

	it('clears redo after a new change', () => {
		const log: string[] = [];
		const history = new CommandHistory();

		history.execute(new AppendCommand(log, 'a'));
		history.undo();
		history.execute(new AppendCommand(log, 'b'));

		expect(history.canRedo).toBe(false);
		expect(history.redoLabelKey).toBeNull();
	});

	it('drops the oldest steps past its limit', () => {
		const log: string[] = [];
		const history = new CommandHistory(2);

		for (const item of ['a', 'b', 'c']) {
			history.execute(new AppendCommand(log, item));
			history.seal();
		}

		expect(history.undo()).toBe(true);
		expect(history.undo()).toBe(true);
		expect(history.undo()).toBe(false);
		expect(log).toEqual(['a']);
	});

	it('does not record a command that throws', () => {
		const history = new CommandHistory();
		const failing = new AppendCommand([], 'x');

		failing.execute = () => {
			throw new Error('nope');
		};

		expect(() => history.execute(failing)).toThrow('nope');
		expect(history.canUndo).toBe(false);
	});

	it('tells listeners about every change until they unsubscribe', () => {
		const history = new CommandHistory();
		const listener = vi.fn();
		const unsubscribe = history.subscribe(listener);

		history.execute(new AppendCommand([], 'a'));
		history.undo();
		history.redo();
		history.clear();
		unsubscribe();
		history.execute(new AppendCommand([], 'b'));

		expect(listener).toHaveBeenCalledTimes(4);
		expect(history.canUndo).toBe(true);
	});

	describe('gestures', () => {
		const element = ElementRegistry.withBuiltIns(new SequentialIdGenerator('id')).create(
			'rectangle',
		);

		function update(opacity: number, gesture: string | null): UpdateElementCommand {
			return new UpdateElementCommand(element, { common: { opacity } }, gesture);
		}

		beforeEach(() => {
			element.updateCommon({ opacity: 1 });
		});

		it('merges the steps of one gesture into one undo step', () => {
			const history = new CommandHistory();

			history.execute(update(0.8, 'drag'));
			history.execute(update(0.6, 'drag'));
			history.execute(update(0.4, 'drag'));
			history.undo();

			expect(element.common.opacity).toBe(1);
			expect(history.canUndo).toBe(false);

			history.redo();

			expect(element.common.opacity).toBe(0.4);
		});

		it('keeps sealed steps, other gestures and steps without a gesture apart', () => {
			const history = new CommandHistory();

			history.execute(update(0.8, 'drag'));
			history.seal();
			history.execute(update(0.6, 'drag'));
			history.execute(update(0.4, 'other'));
			history.execute(update(0.2, null));

			history.undo();
			expect(element.common.opacity).toBe(0.4);
			history.undo();
			expect(element.common.opacity).toBe(0.6);
			history.undo();
			expect(element.common.opacity).toBe(0.8);
		});
	});
});
