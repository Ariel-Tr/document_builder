import { FileRejectionReason } from '../types/file-rejection-reason.type';

/** The files refused for one reason, by name. */
export interface IFileRejection {
	readonly reason: FileRejectionReason;
	readonly names: readonly string[];
}
