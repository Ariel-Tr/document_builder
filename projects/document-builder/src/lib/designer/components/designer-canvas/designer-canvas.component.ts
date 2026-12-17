import {
	afterNextRender,
	Component,
	computed,
	DestroyRef,
	ElementRef,
	inject,
	viewChild,
} from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import { TranslatePipe } from '../../../i18n/pipes/translate.pipe';
import { IconButtonComponent } from '../../../shared/components/icon-button/icon-button.component';
import { iconProvider } from '../../../shared/icons/custom-icons';
import { DesignerActionsService } from '../../services/designer-actions.service';
import { DesignerSelectionService } from '../../services/designer-selection.service';
import { DesignerViewportService } from '../../services/designer-viewport.service';
import { PageImportService } from '../../services/page-import.service';
import { TemplateEditorService } from '../../services/template-editor.service';
import { DesignerPageComponent } from '../designer-page/designer-page.component';

/** The scrolling middle of the designer: every page with its page actions. */
@Component({
	selector: 'doc-designer-canvas',
	imports: [DesignerPageComponent, IconButtonComponent, NgIcon, TranslatePipe],
	viewProviders: [iconProvider],
	templateUrl: './designer-canvas.component.html',
	styleUrl: './designer-canvas.component.scss',
	host: { 'data-designer-canvas': '', tabindex: '-1' },
})
export class DesignerCanvasComponent {
	private readonly editor = inject(TemplateEditorService);
	private readonly selection = inject(DesignerSelectionService);
	private readonly viewport = inject(DesignerViewportService);

	protected readonly actions = inject(DesignerActionsService);
	protected readonly imports = inject(PageImportService);
	protected readonly pages = this.editor.pages;
	protected readonly activePageId = this.selection.activePageId;

	protected readonly limitReached = computed(() => {
		const limit = this.editor.pageLimit();

		return limit !== null && this.pages().length >= limit;
	});

	private readonly scroll = viewChild.required<ElementRef<HTMLElement>>('scroll');

	constructor() {
		const destroyRef = inject(DestroyRef);

		afterNextRender(() => {
			const element = this.scroll().nativeElement;
			const observer = new ResizeObserver(() =>
				this.viewport.area.set({
					width: element.clientWidth,
					height: element.clientHeight,
				}),
			);

			observer.observe(element);
			destroyRef.onDestroy(() => observer.disconnect());
		});
	}

	protected onFiles(event: Event): void {
		const input = event.target;

		if (!(input instanceof HTMLInputElement) || !input.files) {
			return;
		}

		const files = [...input.files];
		input.value = '';
		void this.imports.import(files, this.activePageId());
	}
}
