import { Component, signal, viewChild } from '@angular/core';
import { DesignerComponent } from 'document-builder';
import { ITemplateSummary, ITemplateVersionInfo } from 'document-builder/core';
import { DEMO_TEMPLATE_STORE } from '../../data/demo-template-store.data';
import { SAMPLE_SCHEMA } from './data/sample-schema.data';

/** Shows `<doc-designer>` the way a host app would use it, with in-memory stores. */
@Component({
	selector: 'demo-designer-page',
	imports: [DesignerComponent],
	templateUrl: './designer-demo-page.component.html',
	styleUrl: './designer-demo-page.component.scss',
})
export class DesignerDemoPageComponent {
	protected readonly schema = SAMPLE_SCHEMA;
	protected readonly templateId = signal<string | null>(null);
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
			this.templateId.set(null);
		} else {
			this.templateId.set(select.value);
		}
	}

	protected async onSaved(info: ITemplateVersionInfo): Promise<void> {
		this.lastSaved.set(info);
		this.templateId.set(info.templateId);
		await this.refresh();
	}

	private async refresh(): Promise<void> {
		this.templates.set(await DEMO_TEMPLATE_STORE.list());
	}
}
