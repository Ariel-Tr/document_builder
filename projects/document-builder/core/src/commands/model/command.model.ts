/**
 * One undoable change to a template. The designer never changes the model directly:
 * it creates a command and passes it to `CommandHistory.execute()`.
 */
export abstract class Command {
	/** Translation key naming the change, for "Undo …" and "Redo …" labels. */
	abstract readonly labelKey: string;

	abstract execute(): void;

	abstract undo(): void;

	/**
	 * Whether `next` belongs to the same gesture as this command, such as the many
	 * small moves of one drag. Must not change anything.
	 */
	canMerge(_next: Command): boolean {
		return false;
	}

	/**
	 * Folds `next` (already executed) into this command, so one undo reverts the
	 * whole gesture. Only called after `canMerge(next)` returned `true`.
	 */
	merge(_next: Command): void {}
}
