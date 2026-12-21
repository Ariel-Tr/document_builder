import { FileKind } from '../types/file-kind.type';

/** A file that passed the checks, with the format its content was recognised as. */
export interface IVerifiedFile {
	readonly file: File;
	readonly kind: FileKind;
}
