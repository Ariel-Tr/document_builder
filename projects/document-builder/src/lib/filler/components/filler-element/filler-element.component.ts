import { NgComponentOutlet } from '@angular/common';
import { Component, computed, inject, input, output, signal } from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import {
	BoundFieldElement,
	DateElement,
	DocumentElement,
	ElementInput,
	ElementProps,
	IElementCommon,
	ImageElement,
	IValueContext,
	SignatureElement,
} from 'document-builder/core';
import { ElementBoxDirective } from '../../../elements/directives/element-box.directive';
import { ElementCss } from '../../../elements/model/element-css.model';
import { ElementCatalogService } from '../../../elements/services/element-catalog.service';
import { TranslatePipe } from '../../../i18n/pipes/translate.pipe';
import { TranslationService } from '../../../i18n/services/translation.service';
import { IconButtonComponent } from '../../../shared/components/icon-button/icon-button.component';
import { RESIZE_HANDLES } from '../../../shared/data/resize-handles.data';
import { IPoint } from '../../../shared/interfaces/point.interface';
import { iconProvider } from '../../../shared/icons/custom-icons';
import { ResizeHandle } from '../../../shared/types/resize-handle.type';
import { ARROW_DIRECTIONS } from '../../data/arrow-directions.data';
import { FILLER_DEFAULTS } from '../../data/filler-defaults.data';
import { IFillerGesture } from '../../interfaces/filler-gesture.interface';
import { INudge } from '../../interfaces/nudge.interface';
import { FillerImageService } from '../../services/filler-image.service';
import { FillerInputService } from '../../services/filler-input.service';
import { FillerOverlayService } from '../../services/filler-overlay.service';
import { FillerViewportService } from '../../services/filler-viewport.service';
import { FillControl } from '../../types/fill-control.type';
import { FillerGestureKind } from '../../types/filler-gesture-kind.type';

/**
 * One element on a filler page: its view, and while the document is a draft, what the
 * filler does with it. Editable fields and dates are typed into on the page; images
 * and signatures open the file chooser or the signing pad; on a phone every input opens
 * in the bottom sheet. A filler-movable element has a grip and resize handles; the page
 * runs their gestures.
 */
@Component({
	selector: 'doc-filler-element',
	imports: [NgComponentOutlet, NgIcon, ElementBoxDirective, IconButtonComponent, TranslatePipe],
	viewProviders: [iconProvider],
	templateUrl: './filler-element.component.html',
	styleUrl: './filler-element.component.scss',
})
export class FillerElementComponent {
	private static nextId = 0;

	private readonly catalog = inject(ElementCatalogService);
	private readonly translation = inject(TranslationService);
	private readonly viewport = inject(FillerViewportService);
	private readonly inputs = inject(FillerInputService);
	private readonly overlay = inject(FillerOverlayService);
	protected readonly images = inject(FillerImageService);

	readonly element = input.required<DocumentElement>();
	/** The element's common state, with the box where it is now. */
	readonly common = input.required<IElementCommon>();
	readonly props = input.required<ElementProps>();
	readonly context = input.required<IValueContext>();
	readonly value = input<ElementInput | null>(null);
	/** Stacking position on the page: the element's place in the page's element list. */
	readonly layer = input(0);
	/** Required and still empty: outlined until it is filled. */
	readonly missing = input(false);
	/** The document is a draft, so the inputs and handles show. */
	readonly editable = input(true);

	readonly gestureStart = output<IFillerGesture>();
	readonly nudged = output<INudge>();

	protected readonly resizeHandles = RESIZE_HANDLES;
	/** Names the view, which shows the value, so the phone's fill-in button can point to it. */
	protected readonly viewId = `doc-filler-view-${FillerElementComponent.nextId++}`;
	/** Whether the on-page text input has focus, so it shows instead of the view. */
	protected readonly editingText = signal(false);

	protected readonly view = computed(() => this.catalog.view(this.element().type));

	protected readonly viewInputs = computed(() => ({
		element: this.element(),
		common: this.common(),
		props: this.props(),
		context: this.context(),
		mode: 'fill',
		value: this.value(),
	}));

	protected readonly control = computed<FillControl | null>(() => {
		this.props();
		const kind = this.element().inputKind();

		if (!this.editable() || kind === null) {
			return null;
		}

		if ((kind === 'image' || kind === 'signature') && !this.images.canStore) {
			return 'unavailable';
		}

		if (kind === 'signature') {
			return 'signature';
		}

		if (this.viewport.compact()) {
			return 'sheet';
		}

		return kind;
	});

	protected readonly movable = computed(() => this.editable() && this.common().fillerMovable);
	/** A movable element without an input moves by its whole body, not only the grip. */
	protected readonly bodyMoves = computed(() => this.movable() && this.control() === null);
	protected readonly required = computed(() => this.common().required);

	protected readonly label = computed(() => {
		const label = this.common().label.trim();

		if (label !== '') {
			return label;
		}

		return this.translation.translate(`element.${this.element().type}`);
	});

	/** The name of the button over the element, which says whether it's filled. */
	protected readonly targetLabel = computed(() => {
		const control = this.control();
		const filled = this.value() !== null;
		const isImage = this.element() instanceof ImageElement;
		let key = 'filler.sheet.action';

		if (control === 'signature' && filled) {
			key = 'filler.signature.again';
		} else if (control === 'signature') {
			key = 'filler.signature.action';
		} else if (isImage && filled) {
			key = 'filler.image.change';
		} else if (isImage) {
			key = 'filler.image.action';
		}

		return this.translation.translate(key, { label: this.label() });
	});

	/** Whether this element's move and size panel is open. */
	protected readonly adjusting = computed(
		() => this.overlay.adjusting()?.element.id === this.element().id,
	);

	/** Where the last press on the grip started, to tell a click from a drag. */
	private gripDown: IPoint | null = null;

	protected readonly textStyle = computed(() => {
		this.props();
		const element = this.element();

		if (element instanceof BoundFieldElement) {
			return ElementCss.text(element.props, this.common().color);
		}

		return {};
	});

	protected readonly text = computed(() => {
		this.value();
		const element = this.element();

		if (element instanceof BoundFieldElement) {
			return this.inputs.text(element);
		}

		return '';
	});

	protected readonly date = computed(() => {
		this.value();
		const element = this.element();

		if (element instanceof DateElement) {
			return this.inputs.date(element);
		}

		return '';
	});

	protected onText(event: Event): void {
		const target = event.target;
		const element = this.element();

		if (target instanceof HTMLTextAreaElement && element instanceof BoundFieldElement) {
			this.inputs.setText(element, target.value);
		}
	}

	protected onDate(event: Event): void {
		const target = event.target;
		const element = this.element();

		if (target instanceof HTMLInputElement && element instanceof DateElement) {
			this.inputs.setDate(element, target.value);
			// A refused date isn't kept, so the input shows what the document has.
			target.value = this.inputs.date(element);
		}
	}

	/** Opens the date picker on a click, where the browser allows it. */
	protected openPicker(event: Event): void {
		const target = event.target;

		if (target instanceof HTMLInputElement) {
			try {
				target.showPicker();
			} catch {
				// Not supported, or not allowed here; the input still takes typing.
			}
		}
	}

	protected async onFile(event: Event): Promise<void> {
		const target = event.target;
		const element = this.element();

		if (!(target instanceof HTMLInputElement) || !(element instanceof ImageElement)) {
			return;
		}

		const file = target.files?.[0];

		// Clear it, so choosing the same file again still fires a change.
		target.value = '';

		if (file) {
			this.overlay.notices.set(await this.images.add(element, file));
		}
	}

	protected removeImage(): void {
		const element = this.element();

		if (element instanceof ImageElement) {
			this.images.remove(element);
		}
	}

	protected sign(): void {
		const element = this.element();

		if (element instanceof SignatureElement) {
			this.overlay.signing.set(element);
		}
	}

	protected openSheet(): void {
		this.overlay.sheet.set(this.element());
	}

	protected onBodyPointerDown(event: PointerEvent): void {
		if (this.bodyMoves()) {
			this.startGesture(event, 'move', null);
		}
	}

	protected startGesture(
		event: PointerEvent,
		kind: FillerGestureKind,
		handle: ResizeHandle | null,
	): void {
		if (event.button !== 0) {
			return;
		}

		event.stopPropagation();
		this.gestureStart.emit({ event, elementId: this.element().id, kind, handle });
	}

	protected onGripPointerDown(event: PointerEvent): void {
		this.gripDown = { x: event.clientX, y: event.clientY };
		this.startGesture(event, 'move', null);
	}

	/**
	 * A click on the grip that wasn't a drag, or Enter or Space on it, opens the move and
	 * size panel, or closes it when it's open.
	 */
	protected toggleAdjust(event: MouseEvent, grip: HTMLElement): void {
		const down = this.gripDown;

		this.gripDown = null;

		if (down && event.detail > 0) {
			const moved = Math.hypot(event.clientX - down.x, event.clientY - down.y);

			if (moved >= FILLER_DEFAULTS.dragThresholdPx) {
				return;
			}
		}

		if (this.adjusting()) {
			this.overlay.adjusting.set(null);

			return;
		}

		this.overlay.adjusting.set({ element: this.element(), anchor: grip, label: this.label() });
	}

	/** Arrow keys on the grip move the element; with Alt they resize it; Shift takes bigger steps. */
	protected onGripKeydown(event: KeyboardEvent): void {
		const direction = ARROW_DIRECTIONS[event.key];

		if (!direction) {
			return;
		}

		let step: number = FILLER_DEFAULTS.stepMm;

		if (event.shiftKey) {
			step = FILLER_DEFAULTS.largeStepMm;
		}

		event.preventDefault();
		this.nudged.emit({
			dxMm: direction.x * step,
			dyMm: direction.y * step,
			resize: event.altKey,
		});
	}
}
