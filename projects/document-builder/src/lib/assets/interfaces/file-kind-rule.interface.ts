import { IBytePattern } from './byte-pattern.interface';

/** How a file of one format is recognised. */
export interface IFileKindRule {
	/** Name shown to users, such as `PNG`. */
	readonly label: string;
	readonly mimeTypes: readonly string[];
	/** Lower case, without the dot. */
	readonly extensions: readonly string[];
	/** The file starts with all of these: its format's signature. */
	readonly signature: readonly IBytePattern[];
}
