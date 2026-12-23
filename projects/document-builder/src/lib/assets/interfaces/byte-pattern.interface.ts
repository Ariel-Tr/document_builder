/** Bytes a file holds at a fixed position. */
export interface IBytePattern {
	readonly offset: number;
	readonly bytes: readonly number[];
}
