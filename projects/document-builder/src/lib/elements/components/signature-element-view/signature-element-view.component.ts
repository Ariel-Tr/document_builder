import { Component, computed, inject } from '@angular/core';
import { SignatureElement, SignatureElementProps } from 'document-builder/core';
import { AssetUrlService } from '../../../assets/services/asset-url.service';
import { TranslationService } from '../../../i18n/services/translation.service';
import { ElementViewDirective } from '../../directives/element-view.directive';

/**
 * Draws a signature: the signed image once there is one, otherwise a signing line with
 * the signer's role. Signatures are visual only; legally binding e-signatures are on
 * the roadmap.
 */
@Component({
	selector: 'doc-signature-element-view',
	templateUrl: './signature-element-view.component.html',
	styleUrl: './signature-element-view.component.scss',
})
export class SignatureElementViewComponent extends ElementViewDirective<
	SignatureElementProps,
	SignatureElement
> {
	private readonly assets = inject(AssetUrlService);
	private readonly translation = inject(TranslationService);

	/** The signed image's text alternative, so a screen reader hears that it's signed. */
	protected readonly signedText = computed(() =>
		this.translation.translate('element.signature.signed'),
	);

	protected readonly imageUrl = computed(() => {
		const value = this.value();

		if (value?.kind !== 'signature') {
			return null;
		}

		return this.assets.url(value.assetId);
	});

	protected readonly caption = computed(() => {
		const role = this.props().role.trim();

		if (role === '') {
			return this.translation.translate('element.signature');
		}

		return role;
	});

	/** The signing date under the signature, when the element stamps it. */
	protected readonly dateText = computed(() => {
		const value = this.value();

		if (!this.props().stampDate) {
			return null;
		}

		if (value?.kind === 'signature') {
			return this.translation.formatDate(new Date(value.signedAt), { dateStyle: 'medium' });
		}

		if (this.mode() === 'design') {
			return this.translation.translate('designer.signature.date');
		}

		return null;
	});
}
