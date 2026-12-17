import { inject, Injectable, signal } from '@angular/core';
import { IPaletteDrag } from '../interfaces/palette-drag.interface';
import { PageGeometry } from '../model/page-geometry.model';
import { PaletteItem } from '../types/palette-item.type';
import { DesignerActionsService } from './designer-actions.service';
import { TemplateEditorService } from './template-editor.service';

/**
 * Drags palette items onto a page with our own pointer handling. Pages mark themselves
 * with `data-page-id`, which is how a drop finds its page.
 */
@Injectable()
export class PaletteDragService {
	private readonly actions = inject(DesignerActionsService);
	private readonly editor = inject(TemplateEditorService);

	/** The drag in progress, once the pointer has moved far enough to count as one. */
	readonly drag = signal<IPaletteDrag | null>(null);

	move(item: PaletteItem, label: string, x: number, y: number): void {
		this.drag.set({ item, label, x, y });
	}

	cancel(): void {
		this.drag.set(null);
	}

	/** Adds the item where it was dropped. Returns `false` when it wasn't over a page. */
	drop(x: number, y: number): boolean {
		const drag = this.drag();
		this.drag.set(null);

		if (!drag) {
			return false;
		}

		const target = document
			.elementsFromPoint(x, y)
			.find(
				(element): element is HTMLElement =>
					element instanceof HTMLElement && element.dataset['pageId'] !== undefined,
			);
		const page = this.editor.template()?.findPage(target?.dataset['pageId'] ?? '');

		if (!target || !page) {
			return false;
		}

		const rect = target.getBoundingClientRect();
		const geometry = PageGeometry.of(page);
		const centre = {
			x: ((x - rect.left) / rect.width) * geometry.widthMm,
			y: ((y - rect.top) / rect.height) * geometry.heightMm,
		};

		if (drag.item.kind === 'field') {
			this.actions.addField(drag.item.field, page.id, centre);
		} else {
			this.actions.addElement(drag.item.type, page.id, centre);
		}

		return true;
	}
}
