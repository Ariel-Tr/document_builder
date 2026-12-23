import { inject, Injectable } from '@angular/core';
import { ImageElement } from 'document-builder/core';
import { AssetUrlService } from '../../assets/services/asset-url.service';
import { UploadPolicyService } from '../../assets/services/upload-policy.service';
import { FileKind } from '../../assets/types/file-kind.type';
import { TranslationService } from '../../i18n/services/translation.service';
import { FillerSessionService } from './filler-session.service';

/**
 * Images the filler uploads into image elements set to "uploaded by filler". Each file
 * is checked first, against the element's own size limit, which is never above the
 * host's.
 */
@Injectable()
export class FillerImageService {
	static readonly KINDS: readonly FileKind[] = ['png', 'jpeg', 'webp'];

	private readonly policy = inject(UploadPolicyService);
	private readonly assets = inject(AssetUrlService);
	private readonly session = inject(FillerSessionService);
	private readonly translation = inject(TranslationService);

	/** Whether images can be stored at all: that needs the host's asset store. */
	readonly canStore = this.assets.available;
	/** Value for the file input's `accept` attribute. */
	readonly accept = this.policy.accept(FillerImageService.KINDS);

	/** The largest upload `element` takes, in bytes. */
	maxBytes(element: ImageElement): number {
		return Math.min(this.policy.maxBytes, element.props.maxSizeKb * 1024);
	}

	/**
	 * Checks and stores `file` as the filler's image for `element`. Returns messages for a
	 * refused file or a failed upload; an empty list once the image is in.
	 */
	async add(element: ImageElement, file: File): Promise<string[]> {
		const maxBytes = this.maxBytes(element);
		const check = await this.policy.check([file], FillerImageService.KINDS, maxBytes);
		const [accepted] = check.accepted;

		if (!accepted) {
			return this.policy.describe(check.rejections, FillerImageService.KINDS, maxBytes);
		}

		try {
			const ref = await this.assets.upload(accepted.file);

			this.session.setInput(element, { kind: 'image', assetId: ref.id });

			return [];
		} catch {
			return [this.translation.translate('filler.image.failed')];
		}
	}

	remove(element: ImageElement): void {
		this.session.clearInput(element.id);
	}
}
