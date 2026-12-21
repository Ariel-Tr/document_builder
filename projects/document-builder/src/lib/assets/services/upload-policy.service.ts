import { inject, Injectable } from '@angular/core';
import { DOCUMENT_BUILDER_CONFIG } from '../../config/data/document-builder-config.data';
import { TranslationService } from '../../i18n/services/translation.service';
import { FILE_KIND_RULES } from '../data/file-kind-rules.data';
import { UPLOAD_DEFAULTS } from '../data/upload-defaults.data';
import { IFileCheck } from '../interfaces/file-check.interface';
import { IFileRejection } from '../interfaces/file-rejection.interface';
import { FileVerifier } from '../model/file-verifier.model';
import { FileKind } from '../types/file-kind.type';

/**
 * The host's upload limit and the checks every upload goes through. Components check
 * files here before uploading them, and show `describe()`'s messages for refused ones.
 */
@Injectable({ providedIn: 'root' })
export class UploadPolicyService {
	private readonly translation = inject(TranslationService);

	/** Largest upload in megabytes, from `provideDocumentBuilder({ uploads })`. */
	readonly maxSizeMb =
		inject(DOCUMENT_BUILDER_CONFIG, { optional: true })?.uploads?.maxSizeMb ??
		UPLOAD_DEFAULTS.maxSizeMb;
	readonly maxSizeKb = this.maxSizeMb * 1024;
	readonly maxBytes = this.maxSizeKb * 1024;

	/** Checks `files` against the accepted `kinds` and the size limit. */
	check(files: readonly File[], kinds: readonly FileKind[]): Promise<IFileCheck> {
		return new FileVerifier(kinds, this.maxBytes).check(files);
	}

	/** Value for a file input's `accept` attribute: MIME types and extensions. */
	accept(kinds: readonly FileKind[]): string {
		return kinds
			.flatMap((kind) => {
				const rule = FILE_KIND_RULES[kind];

				return [...rule.mimeTypes, ...rule.extensions.map((extension) => `.${extension}`)];
			})
			.join(',');
	}

	/** The format names, such as `PNG, JPG or WebP`. */
	labels(kinds: readonly FileKind[]): string {
		const labels = kinds.map((kind) => FILE_KIND_RULES[kind].label);

		if (labels.length < 2) {
			return labels.join('');
		}

		return this.translation.translate('common.upload.list', {
			items: labels.slice(0, -1).join(', '),
			last: labels[labels.length - 1],
		});
	}

	/** One translated message per reason, naming the refused files. */
	describe(rejections: readonly IFileRejection[], kinds: readonly FileKind[]): string[] {
		return rejections.map((rejection) => {
			const files = rejection.names.join(', ');

			if (rejection.reason === 'size') {
				return this.translation.translate('common.upload.tooLarge', {
					files,
					size: this.maxSizeMb,
				});
			}

			return this.translation.translate('common.upload.wrongType', {
				files,
				types: this.labels(kinds),
			});
		});
	}
}
