import {
	afterNextRender,
	Component,
	computed,
	DestroyRef,
	effect,
	ElementRef,
	inject,
	Injector,
	input,
	output,
	signal,
	untracked,
	viewChild,
} from '@angular/core';
import {
	FilledDocument,
	IDocumentSummary,
	IFilledDocumentData,
	JsonObject,
	TabOrder,
} from 'document-builder/core';
import { DocumentExportService } from '../../../export/services/document-export.service';
import { TranslatePipe } from '../../../i18n/pipes/translate.pipe';
import { TranslationService } from '../../../i18n/services/translation.service';
import { DialogComponent } from '../../../shared/components/dialog/dialog.component';
import { LoadingIndicatorComponent } from '../../../shared/components/loading-indicator/loading-indicator.component';
import { DocRootDirective } from '../../../shared/directives/doc-root.directive';
import { IFillerRequest } from '../../interfaces/filler-request.interface';
import { FillerImageService } from '../../services/filler-image.service';
import { FillerInputService } from '../../services/filler-input.service';
import { FillerOverlayService } from '../../services/filler-overlay.service';
import { FillerSessionService } from '../../services/filler-session.service';
import { FillerViewportService } from '../../services/filler-viewport.service';
import { SigningService } from '../../services/signing.service';
import { FillerAdjustPanelComponent } from '../filler-adjust-panel/filler-adjust-panel.component';
import { FillerCanvasComponent } from '../filler-canvas/filler-canvas.component';
import { FillerInputSheetComponent } from '../filler-input-sheet/filler-input-sheet.component';
import { FillerToolbarComponent } from '../filler-toolbar/filler-toolbar.component';
import { SignatureDialogComponent } from '../signature-dialog/signature-dialog.component';

/**
 * Where documents are filled in, signed and completed.
 *
 * `<doc-filler [templateId]="id" [data]="data" (completed)="onCompleted($event)" />`
 *
 * It opens, in this order of preference, the draft in `[document]`, the draft with
 * `[documentId]` from the document store, or a new document for the latest version of
 * `[templateId]`, filled with `[data]`. It needs a `templateStore` in
 * `provideDocumentBuilder()`; drafts are saved with a `documentStore`, signatures
 * and filler images need an `assetStore`, and a `pdfRenderer` lets a completed
 * document be downloaded as a PDF.
 */
@Component({
	selector: 'doc-filler',
	imports: [
		DialogComponent,
		FillerAdjustPanelComponent,
		FillerCanvasComponent,
		FillerInputSheetComponent,
		FillerToolbarComponent,
		LoadingIndicatorComponent,
		SignatureDialogComponent,
		TranslatePipe,
	],
	hostDirectives: [DocRootDirective],
	providers: [
		FillerSessionService,
		FillerViewportService,
		FillerOverlayService,
		FillerInputService,
		FillerImageService,
		SigningService,
		DocumentExportService,
	],
	templateUrl: './filler.component.html',
	styleUrl: './filler.component.scss',
})
export class FillerComponent {
	private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
	private readonly translation = inject(TranslationService);

	protected readonly session = inject(FillerSessionService);
	protected readonly viewport = inject(FillerViewportService);
	protected readonly overlay = inject(FillerOverlayService);
	protected readonly exporter = inject(DocumentExportService);
	private readonly injector = inject(Injector);
	private readonly toolbar = viewChild(FillerToolbarComponent);

	/** The template a new document is filled from. */
	readonly templateId = input<string | null>(null);
	/** The data a new document is filled with. A resumed draft keeps its own. */
	readonly data = input<JsonObject>({});
	/** A draft to resume from the document store. */
	readonly documentId = input<string | null>(null);
	/** A draft to resume that the host passes in. */
	readonly document = input<IFilledDocumentData | null>(null);

	/** Emits the document once it is completed (and saved, when there is a document store). */
	readonly completed = output<FilledDocument>();
	/** Emits each time the draft is saved to the document store. */
	readonly draftSaved = output<IDocumentSummary>();

	/** Whether there are changes the document store doesn't have yet. */
	readonly hasUnsavedChanges = this.session.hasUnsavedChanges;

	protected readonly confirmOpen = signal(false);
	protected readonly completing = signal(false);

	protected readonly signHeading = computed(() => {
		const element = this.overlay.signing();
		const label = element?.common.label.trim() ?? '';

		if (label === '') {
			return this.translation.translate('filler.signature.title');
		}

		return label;
	});

	private lastRequest: IFillerRequest | null = null;

	constructor() {
		effect(() => {
			const request: IFillerRequest = {
				templateId: this.templateId(),
				data: this.data(),
				documentId: this.documentId(),
				document: this.document(),
			};

			untracked(() => this.request(request));
		});

		const stop = this.session.onSaved((summary) => {
			if (summary.status === 'draft') {
				this.draftSaved.emit(summary);
			}
		});

		inject(DestroyRef).onDestroy(stop);
	}

	protected retry(): void {
		if (this.lastRequest) {
			void this.session.open(this.lastRequest);
		}
	}

	protected async complete(): Promise<void> {
		if (this.completing()) {
			return;
		}

		this.completing.set(true);

		const document = await this.session.complete();

		this.completing.set(false);
		this.confirmOpen.set(false);

		if (document) {
			this.overlay.adjusting.set(null);
			// Complete is gone, so focus goes to the completion date that took its place.
			afterNextRender(() => this.toolbar()?.focusCompleted(), { injector: this.injector });
			this.completed.emit(document);
		}
	}

	/** Exports the completed document and saves the PDF; a failure shows in a banner. */
	protected async downloadPdf(): Promise<void> {
		const template = this.session.template();
		const document = this.session.document();

		if (!template || !document?.isCompleted || this.exporter.loading()) {
			return;
		}

		await this.exporter.download(document, template);
	}

	/**
	 * Moves to the next element that still stops Complete, after the one with focus, in
	 * page and tab order, and focuses its input.
	 */
	protected focusNextRequired(): void {
		const waiting = new Set(this.session.problems().map((problem) => problem.elementId));
		const order = this.session
			.pages()
			.flatMap((page) => TabOrder.sequence(page.elements))
			.map((element) => element.id)
			.filter((id) => waiting.has(id));

		if (order.length === 0) {
			return;
		}

		const host = this.host.nativeElement;
		const active = host.ownerDocument.activeElement;
		const current = active?.closest('[data-element-id]')?.getAttribute('data-element-id');
		const index = order.indexOf(current ?? '');
		const next = order[(index + 1) % order.length];
		const frame = host.querySelector(`[data-element-id="${CSS.escape(next)}"]`);

		if (!(frame instanceof HTMLElement)) {
			return;
		}

		frame.scrollIntoView({ block: 'center', inline: 'nearest' });

		const target = frame.querySelector('[data-fill-target]');

		if (target instanceof HTMLElement) {
			target.focus({ preventScroll: true });
		}
	}

	/**
	 * Opens the request, unless it names the document already open, or only `[data]`
	 * changed after the filler started work.
	 */
	private request(request: IFillerRequest): void {
		const previous = this.lastRequest;

		this.lastRequest = request;

		if (this.isOpen(request)) {
			return;
		}

		if (previous && FillerComponent.onlyDataChanged(previous, request) && !this.canRestart()) {
			return;
		}

		void this.session.open(request);
	}

	/**
	 * The host named the open document, as it may after `(draftSaved)`. Opening it again
	 * would drop changes made since that save.
	 */
	private isOpen(request: IFillerRequest): boolean {
		return (
			request.document === null &&
			request.documentId !== null &&
			request.documentId === this.session.document()?.id
		);
	}

	/** New data restarts a new document only while nothing was filled in or saved. */
	private canRestart(): boolean {
		const request = this.lastRequest;

		return (
			request !== null &&
			request.documentId === null &&
			request.document === null &&
			!this.session.hasUnsavedChanges() &&
			this.session.saveStatus() === 'idle'
		);
	}

	private static onlyDataChanged(previous: IFillerRequest, next: IFillerRequest): boolean {
		return (
			previous.templateId === next.templateId &&
			previous.documentId === next.documentId &&
			previous.document === next.document &&
			previous.data !== next.data
		);
	}
}
