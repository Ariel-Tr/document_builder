import { FILE_KIND_RULES } from '../data/file-kind-rules.data';
import { UPLOAD_DEFAULTS } from '../data/upload-defaults.data';
import { IFileCheck } from '../interfaces/file-check.interface';
import { IFileKindRule } from '../interfaces/file-kind-rule.interface';
import { IVerifiedFile } from '../interfaces/verified-file.interface';
import { FileKind } from '../types/file-kind.type';
import { FileRejectionReason } from '../types/file-rejection-reason.type';

/**
 * Checks files before upload. A file passes when its content starts with the signature of
 * one of the accepted formats, its MIME type and extension (when it has them) agree with
 * that format, and it is no larger than the limit. A renamed file is refused because its
 * content gives it away.
 */
export class FileVerifier {
	constructor(
		private readonly kinds: readonly FileKind[],
		private readonly maxBytes: number,
	) {}

	async check(files: readonly File[]): Promise<IFileCheck> {
		const accepted: IVerifiedFile[] = [];
		const rejected = new Map<FileRejectionReason, string[]>();

		for (const file of files) {
			const kind = await this.kindOf(file);

			if (kind === null) {
				FileVerifier.reject(rejected, 'type', file);
			} else if (file.size > this.maxBytes) {
				FileVerifier.reject(rejected, 'size', file);
			} else {
				accepted.push({ file, kind });
			}
		}

		return {
			accepted,
			rejections: [...rejected].map(([reason, names]) => ({ reason, names })),
		};
	}

	/** The accepted format `file` is, or `null` when it is none of them. */
	async kindOf(file: File): Promise<FileKind | null> {
		const header = new Uint8Array(
			await file.slice(0, UPLOAD_DEFAULTS.headerBytes).arrayBuffer(),
		);
		const kind = this.kinds.find((candidate) =>
			FileVerifier.matches(FILE_KIND_RULES[candidate], header),
		);

		if (kind === undefined || !FileVerifier.agrees(FILE_KIND_RULES[kind], file)) {
			return null;
		}

		return kind;
	}

	/** Whether the file's MIME type and extension, where present, name the same format. */
	private static agrees(rule: IFileKindRule, file: File): boolean {
		const dot = file.name.lastIndexOf('.');
		const extension = file.name.slice(dot + 1).toLowerCase();
		const typeAgrees = file.type === '' || rule.mimeTypes.includes(file.type);
		const extensionAgrees = dot <= 0 || rule.extensions.includes(extension);

		return typeAgrees && extensionAgrees;
	}

	private static reject(
		rejected: Map<FileRejectionReason, string[]>,
		reason: FileRejectionReason,
		file: File,
	): void {
		rejected.set(reason, [...(rejected.get(reason) ?? []), file.name]);
	}

	private static matches(rule: IFileKindRule, header: Uint8Array): boolean {
		return rule.signature.every((pattern) =>
			pattern.bytes.every((byte, index) => header[pattern.offset + index] === byte),
		);
	}
}
