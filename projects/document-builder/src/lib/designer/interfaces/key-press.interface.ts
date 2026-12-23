/** The parts of a `KeyboardEvent` the shortcuts read. */
export interface IKeyPress {
	readonly key: string;
	readonly ctrlKey: boolean;
	readonly metaKey: boolean;
	readonly shiftKey: boolean;
	readonly altKey: boolean;
}
