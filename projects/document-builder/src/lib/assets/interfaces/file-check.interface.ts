import { IFileRejection } from './file-rejection.interface';
import { IVerifiedFile } from './verified-file.interface';

/** The result of checking files before upload. */
export interface IFileCheck {
	readonly accepted: readonly IVerifiedFile[];
	/** One entry per reason, in the order the reasons were found. Empty when all passed. */
	readonly rejections: readonly IFileRejection[];
}
