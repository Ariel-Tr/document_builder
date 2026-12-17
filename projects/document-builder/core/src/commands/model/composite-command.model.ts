import { Command } from './command.model';

/** Several commands as one undo step, for example moving a multi-selection. */
export class CompositeCommand extends Command {
	constructor(
		private readonly commands: readonly Command[],
		readonly labelKey = 'command.multiple',
	) {
		super();
	}

	execute(): void {
		for (const command of this.commands) {
			command.execute();
		}
	}

	undo(): void {
		for (const command of [...this.commands].reverse()) {
			command.undo();
		}
	}

	/** Merges pairwise when `next` is a composite of the same length whose parts all merge. */
	override canMerge(next: Command): boolean {
		return (
			next instanceof CompositeCommand &&
			next.commands.length === this.commands.length &&
			this.commands.every((command, index) => command.canMerge(next.commands[index]))
		);
	}

	override merge(next: Command): void {
		if (next instanceof CompositeCommand) {
			this.commands.forEach((command, index) => command.merge(next.commands[index]));
		}
	}
}
