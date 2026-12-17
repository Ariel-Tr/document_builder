import { RESIZE_HANDLE_VECTORS } from '../data/resize-handle-vectors.data';
import { IGuide } from '../interfaces/guide.interface';
import { IInteractionItem } from '../interfaces/interaction-item.interface';
import { IInteractionResult } from '../interfaces/interaction-result.interface';
import { IPointerModifiers } from '../interfaces/pointer-modifiers.interface';
import { IPoint } from '../interfaces/point.interface';
import { IRect } from '../interfaces/rect.interface';
import { ResizeHandle } from '../types/resize-handle.type';
import { PageGeometry } from './page-geometry.model';
import { PointerInteraction } from './pointer-interaction.model';
import { SnapEngine } from './snap-engine.model';

/**
 * Resizes one item by a handle. The opposite edge or corner stays where it is, also
 * on a rotated item. Shift on a corner keeps the proportions. Unrotated items snap
 * their moving edges to guides or the grid and stay on the page.
 */
export class ResizeInteraction extends PointerInteraction {
	private readonly vector: IPoint;
	/** Where the pointer grabbed the handle, relative to the handle, in the item's own frame. */
	private readonly grab: IPoint;

	constructor(
		origin: IPoint,
		private readonly geometry: PageGeometry,
		private readonly item: IInteractionItem,
		handle: ResizeHandle,
		private readonly snap: SnapEngine,
		private readonly minSize: number,
	) {
		super(origin);
		this.vector = RESIZE_HANDLE_VECTORS[handle];

		const local = this.toLocal(origin);

		this.grab = {
			x: local.x - (this.vector.x * item.rect.width) / 2,
			y: local.y - (this.vector.y * item.rect.height) / 2,
		};
	}

	update(point: IPoint, modifiers: IPointerModifiers): IInteractionResult {
		const { rect, rotation } = this.item;
		const local = this.toLocal(point);
		const pointer = { x: local.x - this.grab.x, y: local.y - this.grab.y };
		const anchor = {
			x: (-this.vector.x * rect.width) / 2,
			y: (-this.vector.y * rect.height) / 2,
		};
		let width = rect.width;
		let height = rect.height;

		if (this.vector.x !== 0) {
			width = Math.max(this.minSize, this.vector.x * (pointer.x - anchor.x));
		}

		if (this.vector.y !== 0) {
			height = Math.max(this.minSize, this.vector.y * (pointer.y - anchor.y));
		}

		const keepAspect = modifiers.shift && this.vector.x !== 0 && this.vector.y !== 0;

		if (keepAspect) {
			const scale = Math.max(width / rect.width, height / rect.height);
			width = rect.width * scale;
			height = rect.height * scale;
		}

		if (rotation === 0 && !keepAspect) {
			return this.straight(width, height);
		}

		const centreLocal = {
			x: anchor.x + (this.vector.x * width) / 2,
			y: anchor.y + (this.vector.y * height) / 2,
		};
		const offset = PageGeometry.rotate(centreLocal, rotation);
		const centre = PageGeometry.center(rect);
		const next: IRect = {
			x: centre.x + offset.x - width / 2,
			y: centre.y + offset.y - height / 2,
			width,
			height,
		};

		return { changes: [{ id: this.item.id, box: this.geometry.toBox(next) }], guides: [] };
	}

	/** An unrotated resize: moving edges snap, and the result stays on the page. */
	private straight(width: number, height: number): IInteractionResult {
		const rect = this.item.rect;
		const guides: IGuide[] = [];
		let left = rect.x;
		let right = rect.x + rect.width;
		let top = rect.y;
		let bottom = rect.y + rect.height;

		if (this.vector.x === 1) {
			right = this.snapEdge('x', rect.x + width, guides);
		}

		if (this.vector.x === -1) {
			left = this.snapEdge('x', right - width, guides);
		}

		if (this.vector.y === 1) {
			bottom = this.snapEdge('y', rect.y + height, guides);
		}

		if (this.vector.y === -1) {
			top = this.snapEdge('y', bottom - height, guides);
		}

		left = Math.max(0, Math.min(left, right - this.minSize));
		top = Math.max(0, Math.min(top, bottom - this.minSize));
		right = Math.min(this.geometry.widthMm, Math.max(right, left + this.minSize));
		bottom = Math.min(this.geometry.heightMm, Math.max(bottom, top + this.minSize));

		const next = { x: left, y: top, width: right - left, height: bottom - top };

		return { changes: [{ id: this.item.id, box: this.geometry.toBox(next) }], guides };
	}

	private snapEdge(axis: 'x' | 'y', value: number, guides: IGuide[]): number {
		const snapped = this.snap.snapEdge(axis, value);

		if (snapped.guide) {
			guides.push(snapped.guide);
		}

		return snapped.value;
	}

	/** `point` in the item's own frame: relative to its centre, with its rotation undone. */
	private toLocal(point: IPoint): IPoint {
		const centre = PageGeometry.center(this.item.rect);

		return PageGeometry.rotate(
			{ x: point.x - centre.x, y: point.y - centre.y },
			-this.item.rotation,
		);
	}
}
