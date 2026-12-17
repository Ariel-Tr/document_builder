import { HistoryListener } from '../types/history-listener.type';
import { Command } from './command.model';

/** Undo and redo stacks for one template. */
export class CommandHistory {
	private readonly undoStack: Command[] = [];
	private readonly redoStack: Command[] = [];
	private readonly listeners = new Set<HistoryListener>();
	private sealed = true;

	/** `limit` is how many steps can be undone; older steps are dropped. */
	constructor(private readonly limit = 100) {}

	get canUndo(): boolean {
		return this.undoStack.length > 0;
	}

	get canRedo(): boolean {
		return this.redoStack.length > 0;
	}

	/** Label key of the change `undo()` would revert, or `null`. */
	get undoLabelKey(): string | null {
		return this.undoStack[this.undoStack.length - 1]?.labelKey ?? null;
	}

	get redoLabelKey(): string | null {
		return this.redoStack[this.redoStack.length - 1]?.labelKey ?? null;
	}

	/** Runs `command` and records it. It merges into the previous command while a gesture is open. */
	execute(command: Command): void {
		command.execute();

		const previous = this.undoStack[this.undoStack.length - 1];

		if (!this.sealed && previous && previous.canMerge(command)) {
			previous.merge(command);
			this.redoStack.length = 0;
			this.notify();

			return;
		}

		this.undoStack.push(command);

		if (this.undoStack.length > this.limit) {
			this.undoStack.shift();
		}

		this.redoStack.length = 0;
		this.sealed = false;
		this.notify();
	}

	/** Ends the current gesture, so the next command starts a new undo step. Call it on pointer-up. */
	seal(): void {
		this.sealed = true;
	}

	undo(): boolean {
		const command = this.undoStack.pop();

		if (!command) {
			return false;
		}

		command.undo();
		this.redoStack.push(command);
		this.sealed = true;
		this.notify();

		return true;
	}

	redo(): boolean {
		const command = this.redoStack.pop();

		if (!command) {
			return false;
		}

		command.execute();
		this.undoStack.push(command);
		this.sealed = true;
		this.notify();

		return true;
	}

	clear(): void {
		this.undoStack.length = 0;
		this.redoStack.length = 0;
		this.sealed = true;
		this.notify();
	}

	/** Returns a function that removes the listener. */
	subscribe(listener: HistoryListener): () => void {
		this.listeners.add(listener);

		return () => this.listeners.delete(listener);
	}

	private notify(): void {
		for (const listener of this.listeners) {
			listener();
		}
	}
}
