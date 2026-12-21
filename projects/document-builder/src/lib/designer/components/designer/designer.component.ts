import {
	Component,
	computed,
	effect,
	ElementRef,
	inject,
	input,
	output,
	signal,
	untracked,
	viewChild,
} from '@angular/core';
import { IFieldDefinition, ITemplateVersionInfo } from 'document-builder/core';
import { TranslatePipe } from '../../../i18n/pipes/translate.pipe';
import { LoadingIndicatorComponent } from '../../../shared/components/loading-indicator/loading-indicator.component';
import { DocRootDirective } from '../../../shared/directives/doc-root.directive';
import { DesignerShortcuts } from '../../model/designer-shortcuts.model';
import { DesignerActionsService } from '../../services/designer-actions.service';
import { DesignerSchemaService } from '../../services/designer-schema.service';
import { DesignerSelectionService } from '../../services/designer-selection.service';
import { DesignerViewportService } from '../../services/designer-viewport.service';
import { PageImportService } from '../../services/page-import.service';
import { PaletteDragService } from '../../services/palette-drag.service';
import { TemplateEditorService } from '../../services/template-editor.service';
import { DesignerShortcut } from '../../types/designer-shortcut.type';
import { DesignerCanvasComponent } from '../designer-canvas/designer-canvas.component';
import { DesignerDragPreviewComponent } from '../designer-drag-preview/designer-drag-preview.component';
import { DesignerLibraryComponent } from '../designer-library/designer-library.component';
import { DesignerToolbarComponent } from '../designer-toolbar/designer-toolbar.component';
import { PropertiesPanelComponent } from '../properties-panel/properties-panel.component';
import { VersionsDialogComponent } from '../versions-dialog/versions-dialog.component';

/**
 * Where templates are designed.
 *
 * `<doc-designer [schema]="fields" [templateId]="id" (saved)="onSaved($event)" />`
 *
 * Without a `templateId` it starts a new template. It needs a `templateStore` in
 * `provideDocumentBuilder()`; image features also need an `assetStore`.
 */
@Component({
	selector: 'doc-designer',
	imports: [
		DesignerCanvasComponent,
		DesignerDragPreviewComponent,
		DesignerLibraryComponent,
		DesignerToolbarComponent,
		LoadingIndicatorComponent,
		PropertiesPanelComponent,
		TranslatePipe,
		VersionsDialogComponent,
	],
	hostDirectives: [DocRootDirective],
	providers: [
		TemplateEditorService,
		DesignerSchemaService,
		DesignerSelectionService,
		DesignerViewportService,
		DesignerActionsService,
		PageImportService,
		PaletteDragService,
	],
	templateUrl: './designer.component.html',
	styleUrl: './designer.component.scss',
	host: {
		'(keydown)': 'onKeydown($event)',
		'(keyup)': 'onKeyup($event)',
	},
})
export class DesignerComponent {
	private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
	private readonly schemaService = inject(DesignerSchemaService);
	private readonly selection = inject(DesignerSelectionService);
	private readonly actions = inject(DesignerActionsService);

	protected readonly editor = inject(TemplateEditorService);
	protected readonly paletteDrag = inject(PaletteDragService);

	/** The host's data fields, for the field picker and Generate from data. */
	readonly schema = input<readonly IFieldDefinition[]>([]);
	/** The template to open; `null` starts a new one. */
	readonly templateId = input<string | null>(null);
	/** Emits each saved version, including one made by restoring an older version. */
	readonly saved = output<ITemplateVersionInfo>();

	/** Whether the open template has changes that aren't saved. */
	readonly hasUnsavedChanges = this.editor.hasUnsavedChanges;

	protected readonly leftOpen = signal(false);
	protected readonly rightOpen = signal(false);
	protected readonly versionsOpen = signal(false);

	private readonly canvas = viewChild(DesignerCanvasComponent, { read: ElementRef });

	/**
	 * Where the designer starts on screen. It contains fixed elements (it is a size
	 * container), so the drag preview is placed relative to it.
	 */
	protected readonly origin = computed(() => {
		this.paletteDrag.drag();
		const rect = this.host.nativeElement.getBoundingClientRect();

		return { x: rect.left, y: rect.top };
	});

	constructor() {
		effect(() => this.schemaService.fields.set(this.schema()));

		effect(() => {
			const id = this.templateId();

			untracked(() => {
				if (id === null || id !== this.editor.template()?.id) {
					void this.editor.open(id);
				}
			});
		});
	}

	protected async save(): Promise<void> {
		const info = await this.editor.save();

		if (info) {
			this.saved.emit(info);
		}
	}

	protected retry(): void {
		void this.editor.open(this.templateId());
	}

	protected toggleLeft(): void {
		this.leftOpen.set(!this.leftOpen());
		this.rightOpen.set(false);
	}

	protected toggleRight(): void {
		this.rightOpen.set(!this.rightOpen());
		this.leftOpen.set(false);
	}

	protected onKeydown(event: KeyboardEvent): void {
		const shortcut = DesignerShortcuts.resolve(event);

		if (!shortcut) {
			return;
		}

		const target = event.target;
		const inField = DesignerComponent.isTextField(target);

		if (shortcut.kind === 'save') {
			event.preventDefault();
			void this.save();

			return;
		}

		if (inField) {
			return;
		}

		if (shortcut.kind === 'undo' || shortcut.kind === 'redo') {
			event.preventDefault();
			this.runHistory(shortcut.kind);

			return;
		}

		const inCanvas = target instanceof Element && target.closest('[data-designer-canvas]');

		if (shortcut.kind === 'deselect' && (this.leftOpen() || this.rightOpen())) {
			this.leftOpen.set(false);
			this.rightOpen.set(false);

			return;
		}

		if (inCanvas) {
			event.preventDefault();
			this.runOnSelection(shortcut);
		}
	}

	/** Releasing an arrow key ends a keyboard move or resize, so the next one is a new undo step. */
	protected onKeyup(event: KeyboardEvent): void {
		if (event.key.startsWith('Arrow')) {
			this.actions.seal();
		}
	}

	private runHistory(kind: 'undo' | 'redo'): void {
		if (kind === 'undo') {
			this.editor.undo();
		} else {
			this.editor.redo();
		}
	}

	private runOnSelection(shortcut: DesignerShortcut): void {
		switch (shortcut.kind) {
			case 'delete':
				this.actions.deleteSelection();
				this.canvas()?.nativeElement.focus();
				break;
			case 'duplicate':
				this.actions.duplicateSelection();
				break;
			case 'forward':
				this.actions.reorder(1);
				break;
			case 'backward':
				this.actions.reorder(-1);
				break;
			case 'deselect':
				this.selection.clear();
				this.canvas()?.nativeElement.focus();
				break;
			case 'nudge':
				this.actions.nudge(shortcut.dx, shortcut.dy);
				break;
			case 'resize':
				this.actions.resizeBy(shortcut.dx, shortcut.dy);
				break;
		}
	}

	private static isTextField(target: EventTarget | null): boolean {
		if (!(target instanceof HTMLElement)) {
			return false;
		}

		return (
			target instanceof HTMLTextAreaElement ||
			target instanceof HTMLSelectElement ||
			(target instanceof HTMLInputElement && target.type !== 'checkbox') ||
			target.isContentEditable
		);
	}
}
