import { NgComponentOutlet } from '@angular/common';
import {
	afterNextRender,
	afterRenderEffect,
	Component,
	computed,
	ElementRef,
	inject,
	Injector,
	input,
	output,
	signal,
	viewChild,
} from '@angular/core';
import {
	DocumentElement,
	ElementProps,
	IElementCommon,
	IValueContext,
	TextElement,
} from 'document-builder/core';
import { ElementBoxDirective } from '../../../elements/directives/element-box.directive';
import { ElementCss } from '../../../elements/model/element-css.model';
import { ElementCatalogService } from '../../../elements/services/element-catalog.service';
import { TranslationService } from '../../../i18n/services/translation.service';
import { RESIZE_HANDLES } from '../../../shared/data/resize-handles.data';
import { IGestureStart } from '../../interfaces/gesture-start.interface';
import { DesignerActionsService } from '../../services/designer-actions.service';
import { DesignerSelectionService } from '../../services/designer-selection.service';
import { GestureKind } from '../../types/gesture-kind.type';
import { ResizeHandle } from '../../../shared/types/resize-handle.type';

/**
 * One element on a designer page: its view, its selection outline and handles, and
 * on-page text editing (double-click a text element). Pointer gestures are reported to
 * the page, which runs them.
 */
@Component({
	selector: 'doc-designer-element',
	imports: [NgComponentOutlet, ElementBoxDirective],
	templateUrl: './designer-element.component.html',
	styleUrl: './designer-element.component.scss',
})
export class DesignerElementComponent {
	private readonly catalog = inject(ElementCatalogService);
	private readonly translation = inject(TranslationService);
	private readonly actions = inject(DesignerActionsService);
	private readonly selection = inject(DesignerSelectionService);
	private readonly injector = inject(Injector);

	readonly element = input.required<DocumentElement>();
	readonly common = input.required<IElementCommon>();
	readonly props = input.required<ElementProps>();
	readonly context = input.required<IValueContext>();
	readonly selected = input(false);
	/** Shows the resize and rotate handles: only when it is the one selected element. */
	readonly handles = input(false);
	/** The page's tab stop; the others are reached with Tab from it. */
	readonly tabStop = input(false);
	/** Only the outline and handles, for watermarks, whose view the page draws. */
	readonly outlineOnly = input(false);

	readonly gestureStart = output<IGestureStart>();
	/** Tab or Shift+Tab; the page moves focus and prevents the default when it can. */
	readonly tabbed = output<KeyboardEvent>();
	readonly focused = output<void>();

	protected readonly resizeHandles = RESIZE_HANDLES;
	protected readonly editing = signal(false);

	private readonly frame = viewChild.required<ElementRef<HTMLElement>>('frame');
	private readonly editor = viewChild<ElementRef<HTMLTextAreaElement>>('editor');

	protected readonly view = computed(() => this.catalog.view(this.element().type));

	protected readonly viewInputs = computed(() => ({
		element: this.element(),
		common: this.common(),
		props: this.props(),
		context: this.context(),
		mode: 'design',
	}));

	protected readonly label = computed(() => {
		const type = this.translation.translate(`element.${this.element().type}`);
		const name = this.common().label.trim();

		if (name === '') {
			return type;
		}

		return `${type}: ${name}`;
	});

	protected readonly tabIndex = computed(() => {
		if (this.outlineOnly()) {
			return null;
		}

		if (this.tabStop()) {
			return 0;
		}

		return -1;
	});

	protected readonly editorStyle = computed(() => {
		const element = this.element();
		this.props();

		if (!(element instanceof TextElement)) {
			return {};
		}

		return ElementCss.text(element.props, this.common().color);
	});

	protected readonly editorText = computed(() => {
		const element = this.element();
		this.props();

		if (element instanceof TextElement) {
			return element.props.text;
		}

		return '';
	});

	constructor() {
		// A newly added element may land outside the visible part of the page.
		afterRenderEffect({
			write: () => {
				if (this.selection.revealed() !== this.element().id) {
					return;
				}

				this.frame().nativeElement.scrollIntoView({ block: 'nearest', inline: 'nearest' });
				this.selection.revealDone();
			},
		});
	}

	focus(options?: FocusOptions): void {
		this.frame().nativeElement.focus(options);
	}

	protected onPointerDown(
		event: PointerEvent,
		kind: GestureKind,
		handle: ResizeHandle | null,
	): void {
		if (event.button !== 0 || this.editing()) {
			return;
		}

		event.stopPropagation();
		this.gestureStart.emit({ event, elementId: this.element().id, kind, handle, area: false });
	}

	protected onFocus(): void {
		// Keyboard focus selects; a pointer-down has already handled selection itself.
		if (this.frame().nativeElement.matches(':focus-visible')) {
			this.focused.emit();
		}
	}

	protected onKeydown(event: KeyboardEvent): void {
		if (event.key === 'Tab') {
			this.tabbed.emit(event);
		}

		if (event.key === 'Enter' && this.element() instanceof TextElement) {
			event.preventDefault();
			this.startEditing();
		}
	}

	protected startEditing(): void {
		if (!(this.element() instanceof TextElement)) {
			return;
		}

		this.editing.set(true);
		afterNextRender(
			() => {
				const editor = this.editor()?.nativeElement;
				editor?.focus();
				editor?.select();
			},
			{ injector: this.injector },
		);
	}

	protected onEditorKeydown(event: KeyboardEvent): void {
		event.stopPropagation();

		if (event.key === 'Escape') {
			this.editing.set(false);
			this.focus();
		}

		if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
			this.editor()?.nativeElement.blur();
		}
	}

	protected finishEditing(): void {
		const editor = this.editor()?.nativeElement;

		if (!this.editing() || !editor) {
			return;
		}

		this.editing.set(false);

		if (editor.value !== this.editorText()) {
			this.actions.updateProps(this.element(), { text: editor.value });
			this.actions.seal();
		}
	}
}
