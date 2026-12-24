import { inject, Injectable } from '@angular/core';
import { IDeviceConfirmationRecord, SignatureElement } from 'document-builder/core';
import { AssetUrlService } from '../../assets/services/asset-url.service';
import { DOCUMENT_BUILDER_CONFIG } from '../../config/data/document-builder-config.data';
import { SIGNATURE_TARGET_FACTORY } from '../data/signature-target-factory.data';
import { SignatureDrawing } from '../model/signature-drawing.model';
import { SignatureImage } from '../model/signature-image.model';
import { SigningPlan } from '../types/signing-plan.type';
import { FillerSessionService } from './filler-session.service';

/**
 * Signing one signature element: whether the device confirms it first (DESIGN.md §10),
 * turning the drawing into a transparent PNG in the element's ink, storing it through
 * the asset store, and recording the signature and its confirmation on the document.
 */
@Injectable()
export class SigningService {
	private readonly provider =
		inject(DOCUMENT_BUILDER_CONFIG, { optional: true })?.deviceConfirmation ?? null;
	private readonly session = inject(FillerSessionService);
	private readonly assets = inject(AssetUrlService);
	private readonly createTarget = inject(SIGNATURE_TARGET_FACTORY);

	/** Whether signatures can be stored at all: that needs the host's asset store. */
	readonly canStore = this.assets.available;

	/** How `element` is signed on this device. Ask when the pad opens. */
	async plan(element: SignatureElement): Promise<SigningPlan> {
		const setting = element.props.confirmation;

		if (setting === 'off') {
			return { kind: 'plain' };
		}

		if (!this.provider) {
			if (setting === 'required') {
				return { kind: 'blocked', messageKey: 'filler.signature.noProvider' };
			}

			return { kind: 'unconfirmed' };
		}

		if (await this.isAvailable()) {
			return { kind: 'confirm' };
		}

		if (setting === 'required') {
			return { kind: 'blocked', messageKey: 'filler.signature.unavailable' };
		}

		return { kind: 'unconfirmed' };
	}

	/**
	 * Makes the image, confirms on the device when the plan says so, then stores the
	 * image and records the signature. Returns `null` once signed, or the translation key
	 * of what went wrong; nothing is recorded then, so the signer can try again.
	 */
	async sign(
		element: SignatureElement,
		drawing: SignatureDrawing,
		plan: SigningPlan,
	): Promise<string | null> {
		const document = this.session.document();

		if (plan.kind === 'blocked') {
			return plan.messageKey;
		}

		if (!document || !this.canStore) {
			return 'filler.signature.needsStore';
		}

		if (drawing.isEmpty) {
			return 'filler.signature.empty';
		}

		let image: Blob;

		try {
			const size = this.session.sizeOf(element);

			image = await SignatureImage.render(
				drawing,
				this.createTarget(),
				size.widthMm,
				size.heightMm,
				element.common.color,
				element.props.inkWidth,
			);
		} catch {
			return 'filler.signature.imageFailed';
		}

		let record: IDeviceConfirmationRecord | null = null;

		if (plan.kind === 'confirm' && this.provider) {
			try {
				record = await this.provider.confirm({
					documentId: document.id,
					elementId: element.id,
					role: element.props.role,
				});
			} catch {
				return 'filler.signature.confirmFailed';
			}

			// The contract is to reject, but a provider that reports a failure isn't a pass.
			if (record.status !== 'confirmed') {
				return 'filler.signature.confirmFailed';
			}
		}

		let assetId: string;

		try {
			const file = new File([image], 'signature.png', { type: 'image/png' });

			assetId = (await this.assets.upload(file)).id;
		} catch {
			return 'filler.signature.uploadFailed';
		}

		const signedAt = new Date().toISOString();

		this.session.setInput(element, { kind: 'signature', assetId, signedAt });

		if (record) {
			this.session.recordConfirmation({ ...record, elementId: element.id });
		} else if (plan.kind === 'unconfirmed') {
			this.session.recordConfirmation({
				elementId: element.id,
				status: 'unconfirmed',
				at: signedAt,
				proof: null,
			});
		}

		return null;
	}

	private async isAvailable(): Promise<boolean> {
		try {
			return (await this.provider?.isAvailable()) ?? false;
		} catch {
			return false;
		}
	}
}
