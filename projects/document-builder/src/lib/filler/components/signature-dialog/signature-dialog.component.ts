import { DOCUMENT } from '@angular/common';
import {
	Component,
	computed,
	DestroyRef,
	effect,
	inject,
	input,
	signal,
	untracked,
} from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import { SignatureElement } from 'document-builder/core';
import { TranslatePipe } from '../../../i18n/pipes/translate.pipe';
import { IconButtonComponent } from '../../../shared/components/icon-button/icon-button.component';
import { ModalDirective } from '../../../shared/directives/modal.directive';
import { iconProvider } from '../../../shared/icons/custom-icons';
import { OrientationLock } from '../../model/orientation-lock.model';
import { SignatureDrawing } from '../../model/signature-drawing.model';
import { FillerSessionService } from '../../services/filler-session.service';
import { SigningService } from '../../services/signing.service';
import { SigningPlan } from '../../types/signing-plan.type';
import { SignaturePadComponent } from '../signature-pad/signature-pad.component';

/**
 * The signing pad in a dialog: Clear, Undo, Cancel and Sign. On a phone (`compact`) it
 * fills the screen and turns to landscape where the browser allows it, or asks the
 * signer to turn the phone. A failed device confirmation keeps it open with a message.
 */
@Component({
	selector: 'doc-signature-dialog',
	imports: [IconButtonComponent, NgIcon, SignaturePadComponent, TranslatePipe],
	viewProviders: [iconProvider],
	templateUrl: './signature-dialog.component.html',
	styleUrl: './signature-dialog.component.scss',
})
export class SignatureDialogComponent extends ModalDirective {
	private readonly session = inject(FillerSessionService);
	private readonly signing = inject(SigningService);
	private readonly document = inject(DOCUMENT);
	private readonly orientation = new OrientationLock(this.document);

	/** The signature being signed; the dialog is open while there is one. */
	readonly element = input<SignatureElement | null>(null);
	/** Phone layout: full screen, landscape. */
	readonly compact = input(false);

	protected readonly drawing = signal(new SignatureDrawing());
	protected readonly revision = signal(0);
	protected readonly plan = signal<SigningPlan | null>(null);
	protected readonly message = signal<string | null>(null);
	protected readonly busy = signal(false);
	protected readonly portrait = signal(false);
	protected readonly locked = signal(false);

	protected readonly size = computed(() => {
		const element = this.element();

		if (!element) {
			return { widthMm: 1, heightMm: 1 };
		}

		return this.session.sizeOf(element);
	});

	protected readonly isEmpty = computed(() => {
		this.revision();

		return this.drawing().isEmpty;
	});

	protected readonly canUndo = computed(() => {
		this.revision();

		return this.drawing().strokeCount > 0;
	});

	/** Why this device can't sign, when the signature needs a confirmation it can't give. */
	protected readonly blockedKey = computed(() => {
		const plan = this.plan();

		if (plan?.kind === 'blocked') {
			return plan.messageKey;
		}

		return null;
	});

	protected readonly canSign = computed(
		() => !this.isEmpty() && this.plan() !== null && !this.blockedKey() && !this.busy(),
	);

	/** Ask to turn the phone where the browser couldn't turn the screen itself. */
	protected readonly turnHint = computed(
		() => this.compact() && this.portrait() && !this.locked(),
	);

	protected readonly role = computed(() => this.element()?.props.role.trim() ?? '');

	constructor() {
		super();
		this.watchOrientation();

		effect(() => {
			const element = this.element();

			untracked(() => this.reset(element));
		});
	}

	protected clear(): void {
		this.drawing().clear();
		this.message.set(null);
		this.revision.update((value) => value + 1);
	}

	protected undo(): void {
		this.drawing().undo();
		this.revision.update((value) => value + 1);
	}

	protected onDrawn(): void {
		this.message.set(null);
		this.revision.update((value) => value + 1);
	}

	protected async sign(): Promise<void> {
		const element = this.element();
		const plan = this.plan();

		if (!element || !plan || !this.canSign()) {
			return;
		}

		this.busy.set(true);
		this.message.set(null);

		const error = await this.signing.sign(element, this.drawing(), plan);

		this.busy.set(false);

		if (this.element() !== element) {
			return;
		}

		if (error === null) {
			this.closed.emit();
		} else {
			this.message.set(error);
		}
	}

	/** A new drawing and plan for each signature the dialog opens on. */
	private async reset(element: SignatureElement | null): Promise<void> {
		this.drawing.set(new SignatureDrawing());
		this.revision.set(0);
		this.plan.set(null);
		this.message.set(null);
		this.busy.set(false);

		if (!element) {
			this.locked.set(false);
			await this.orientation.release();

			return;
		}

		if (this.compact()) {
			this.locked.set(await this.orientation.landscape());
		}

		const plan = await this.signing.plan(element);

		if (this.element() === element) {
			this.plan.set(plan);
		}
	}

	private watchOrientation(): void {
		const view = this.document.defaultView;

		if (typeof view?.matchMedia !== 'function') {
			return;
		}

		const query = view.matchMedia('(orientation: portrait)');
		const update = (): void => this.portrait.set(query.matches);

		update();
		query.addEventListener('change', update);
		inject(DestroyRef).onDestroy(() => {
			query.removeEventListener('change', update);
			void this.orientation.release();
		});
	}
}
