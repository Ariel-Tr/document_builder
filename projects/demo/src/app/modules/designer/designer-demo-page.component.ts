import { Component, inject, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { DesignerComponent } from 'document-builder';
import { ITemplateSummary, ITemplateVersionInfo } from 'document-builder/core';
import { map } from 'rxjs';
import { DEMO_TEMPLATE_STORE } from '../../data/demo-template-store.data';
import { SAMPLE_SCHEMA } from '../../data/sample-schema.data';
import { TEMPLATE_QUERY_PARAM } from '../../data/template-query-param.data';

/**
 * Shows `<doc-designer>` the way a host app would use it, with in-memory stores. The open
 * template is in the URL (`?template=<id>`), so a reload or a shared link opens it again.
 */
@Component({
	selector: 'demo-designer-page',
	imports: [DesignerComponent],
	templateUrl: './designer-demo-page.component.html',
	styleUrl: './designer-demo-page.component.scss',
})
export class DesignerDemoPageComponent {
	private readonly router = inject(Router);
	private readonly route = inject(ActivatedRoute);

	protected readonly schema = SAMPLE_SCHEMA;
	/** The open template, from the URL; `null` starts a new one. */
	protected readonly templateId = toSignal(
		this.route.queryParamMap.pipe(map((params) => params.get(TEMPLATE_QUERY_PARAM))),
		{ requireSync: true },
	);
	protected readonly templates = signal<readonly ITemplateSummary[]>([]);
	protected readonly lastSaved = signal<ITemplateVersionInfo | null>(null);

	private readonly designer = viewChild.required(DesignerComponent);

	constructor() {
		void this.refresh();
	}

	/** The host decides what to do with unsaved changes; the demo asks for a save first. */
	protected hasUnsavedChanges(): boolean {
		return this.designer().hasUnsavedChanges();
	}

	protected onTemplate(event: Event): void {
		const select = event.target;

		if (!(select instanceof HTMLSelectElement)) {
			return;
		}

		if (select.value === '') {
			void this.open(null);
		} else {
			void this.open(select.value);
		}
	}

	protected async onSaved(info: ITemplateVersionInfo): Promise<void> {
		this.lastSaved.set(info);
		// The first save gives a new template its ID: the same template, so no new history entry.
		await this.open(info.templateId, true);
		await this.refresh();
	}

	/** Puts `id` in the URL, which opens that template. */
	private open(id: string | null, replaceUrl = false): Promise<boolean> {
		return this.router.navigate([], {
			relativeTo: this.route,
			queryParams: { [TEMPLATE_QUERY_PARAM]: id },
			queryParamsHandling: 'merge',
			replaceUrl,
		});
	}

	private async refresh(): Promise<void> {
		this.templates.set(await DEMO_TEMPLATE_STORE.list());
	}
}
