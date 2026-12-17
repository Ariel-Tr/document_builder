import { Component, effect, inject, input, output, signal } from '@angular/core';
import { ITemplateVersionInfo } from 'document-builder/core';
import { TranslatePipe } from '../../../i18n/pipes/translate.pipe';
import { TranslationService } from '../../../i18n/services/translation.service';
import { DialogComponent } from '../../../shared/components/dialog/dialog.component';
import { LoadingIndicatorComponent } from '../../../shared/components/loading-indicator/loading-indicator.component';
import { TemplateEditorService } from '../../services/template-editor.service';

/** The saved versions of the open template. Restoring saves that version as the newest. */
@Component({
	selector: 'doc-versions-dialog',
	imports: [DialogComponent, LoadingIndicatorComponent, TranslatePipe],
	templateUrl: './versions-dialog.component.html',
	styleUrl: './versions-dialog.component.scss',
})
export class VersionsDialogComponent {
	private readonly translation = inject(TranslationService);

	protected readonly editor = inject(TemplateEditorService);

	readonly open = input.required<boolean>();
	readonly closed = output<void>();
	readonly restored = output<ITemplateVersionInfo>();

	protected readonly versions = signal<readonly ITemplateVersionInfo[]>([]);
	protected readonly loading = signal(false);

	constructor() {
		effect(() => {
			if (this.open()) {
				void this.load();
			}
		});
	}

	protected savedAt(version: ITemplateVersionInfo): string {
		return this.translation.formatDate(new Date(version.savedAt), {
			dateStyle: 'medium',
			timeStyle: 'short',
		});
	}

	protected isLatest(version: ITemplateVersionInfo): boolean {
		const versions = this.versions();

		return version.version === versions[versions.length - 1]?.version;
	}

	protected async restore(version: ITemplateVersionInfo): Promise<void> {
		const info = await this.editor.restore(version.version);

		if (info) {
			this.restored.emit(info);
			this.closed.emit();
		}
	}

	private async load(): Promise<void> {
		this.loading.set(true);
		this.versions.set(await this.editor.versions());
		this.loading.set(false);
	}
}
