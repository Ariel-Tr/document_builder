import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FillerComponent } from 'document-builder';
import {
	DataSchema,
	FilledDocument,
	IDocumentSummary,
	ITemplateSummary,
} from 'document-builder/core';
import { DEMO_DEVICE_CONFIRMATION } from '../../data/demo-device-confirmation.data';
import { DEMO_DOCUMENT_STORE } from '../../data/demo-document-store.data';
import { DEMO_TEMPLATE_STORE } from '../../data/demo-template-store.data';
import { DOCUMENT_QUERY_PARAM } from '../../data/document-query-param.data';
import { SAMPLE_SCHEMA } from '../../data/sample-schema.data';
import { TEMPLATE_QUERY_PARAM } from '../../data/template-query-param.data';

/**
 * Shows `<doc-filler>` the way a host app would use it, with in-memory stores and the
 * sample data. `?template=<id>` starts a new document; `?document=<id>` opens a saved
 * one. After its first save, a new document's ID goes in the URL.
 */
@Component({
	selector: 'demo-filler-page',
	imports: [FillerComponent, RouterLink],
	templateUrl: './filler-demo-page.component.html',
	styleUrl: './filler-demo-page.component.scss',
})
export class FillerDemoPageComponent {
	private readonly router = inject(Router);
	private readonly route = inject(ActivatedRoute);
	private readonly params = toSignal(this.route.queryParamMap, { requireSync: true });

	/** The sample data every new document is filled with. */
	protected readonly data = new DataSchema(SAMPLE_SCHEMA).exampleData();
	protected readonly templateId = computed(() => this.params().get(TEMPLATE_QUERY_PARAM));
	protected readonly documentId = computed(() => this.params().get(DOCUMENT_QUERY_PARAM));
	protected readonly hasRequest = computed(
		() => this.templateId() !== null || this.documentId() !== null,
	);
	protected readonly templates = signal<readonly ITemplateSummary[]>([]);
	protected readonly documents = signal<readonly IDocumentSummary[]>([]);
	protected readonly message = signal<string | null>(null);
	/** Whether this device has registered for the demo's device check. */
	protected readonly registered = signal(DEMO_DEVICE_CONFIRMATION.isRegistered());

	private readonly filler = viewChild(FillerComponent);

	constructor() {
		void this.refresh();
	}

	/** The host decides what to do with unsaved changes; the demo waits for the save. */
	protected hasUnsavedChanges(): boolean {
		return this.filler()?.hasUnsavedChanges() ?? false;
	}

	protected documentLabel(summary: IDocumentSummary): string {
		const template = this.templates().find((item) => item.id === summary.templateId);
		const name = template?.name || 'Untitled template';
		const time = new Date(summary.updatedAt).toLocaleTimeString([], {
			hour: '2-digit',
			minute: '2-digit',
		});

		if (summary.status === 'completed') {
			return `${name}: completed ${time}`;
		}

		return `${name}: draft, saved ${time}`;
	}

	protected onTemplate(event: Event): void {
		const select = event.target;

		if (select instanceof HTMLSelectElement && select.value !== '') {
			this.message.set(null);
			void this.navigate(select.value, null);
		}
	}

	protected onDocument(event: Event): void {
		const select = event.target;

		if (select instanceof HTMLSelectElement && select.value !== '') {
			this.message.set(null);
			void this.navigate(null, select.value);
		}
	}

	protected async onDraftSaved(summary: IDocumentSummary): Promise<void> {
		this.message.set('Draft saved.');
		await this.keep(summary.id);
	}

	protected async onCompleted(document: FilledDocument): Promise<void> {
		this.message.set('Completed. The document can no longer be changed.');
		await this.keep(document.id);
	}

	protected forgetDevice(): void {
		DEMO_DEVICE_CONFIRMATION.forget();
		this.registered.set(false);
		this.message.set(
			'This device is forgotten, so the next signature registers it again. ' +
				'Its old passkey stays in your device settings.',
		);
	}

	/** Puts a saved document in the URL, which the filler keeps open as it is. */
	private async keep(documentId: string): Promise<void> {
		if (this.documentId() !== documentId) {
			await this.navigate(null, documentId, true);
		}

		await this.refresh();
	}

	private navigate(
		templateId: string | null,
		documentId: string | null,
		replaceUrl = false,
	): Promise<boolean> {
		return this.router.navigate([], {
			relativeTo: this.route,
			queryParams: { [TEMPLATE_QUERY_PARAM]: templateId, [DOCUMENT_QUERY_PARAM]: documentId },
			queryParamsHandling: 'merge',
			replaceUrl,
		});
	}

	private async refresh(): Promise<void> {
		this.templates.set(await DEMO_TEMPLATE_STORE.list());
		this.documents.set(await DEMO_DOCUMENT_STORE.list());
		// The first signature registers the device; it's saved with the draft that follows.
		this.registered.set(DEMO_DEVICE_CONFIRMATION.isRegistered());
	}
}
