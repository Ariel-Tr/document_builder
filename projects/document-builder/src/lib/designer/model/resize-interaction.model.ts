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
 * their moving edges to guides or the grid. Items stay inside their bounds (the page, or
 * an element's movable area), and a movable area can't shrink past its element.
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
			let scale = Math.max(width / rect.width, height / rect.height);

			if (rotation === 0) {
				scale = this.limitScale(scale);
			}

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
		let next: IRect = {
			x: centre.x + offset.x - width / 2,
			y: centre.y + offset.y - height / 2,
			width,
			height,
		};

		// A rotated item's unrotated box stays inside its bounds, as a move keeps it.
		if (rotation !== 0) {
			next = PageGeometry.fit(next, this.bounds);
		}

		return { changes: [{ id: this.item.id, box: this.geometry.toBox(next) }], guides: [] };
	}

	private get bounds(): IRect {
		return this.item.bounds ?? this.geometry.rect;
	}

	/** An unrotated resize: moving edges snap, and the result stays inside its bounds. */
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

		const bounds = this.bounds;
		const inner = this.item.contains ?? null;
		let maxLeft = right - this.minSize;
		let maxTop = bottom - this.minSize;

		if (inner) {
			maxLeft = Math.min(maxLeft, inner.x);
			maxTop = Math.min(maxTop, inner.y);
		}

		left = Math.max(bounds.x, Math.min(left, maxLeft));
		top = Math.max(bounds.y, Math.min(top, maxTop));

		let minRight = left + this.minSize;
		let minBottom = top + this.minSize;

		if (inner) {
			minRight = Math.max(minRight, inner.x + inner.width);
			minBottom = Math.max(minBottom, inner.y + inner.height);
		}

		right = Math.min(bounds.x + bounds.width, Math.max(right, minRight));
		bottom = Math.min(bounds.y + bounds.height, Math.max(bottom, minBottom));

		const next = { x: left, y: top, width: right - left, height: bottom - top };

		return { changes: [{ id: this.item.id, box: this.geometry.toBox(next) }], guides };
	}

	/**
	 * Limits a proportional corner resize of an unrotated item: it stays inside its bounds,
	 * keeps what it contains, and doesn't get smaller than the minimum size.
	 */
	private limitScale(scale: number): number {
		const rect = this.item.rect;
		const bounds = this.bounds;
		const inner = this.item.contains ?? null;
		let maxWidth = rect.x + rect.width - bounds.x;
		let maxHeight = rect.y + rect.height - bounds.y;
		let minWidth = this.minSize;
		let minHeight = this.minSize;

		if (this.vector.x === 1) {
			maxWidth = bounds.x + bounds.width - rect.x;
		}

		if (this.vector.y === 1) {
			maxHeight = bounds.y + bounds.height - rect.y;
		}

		if (inner && this.vector.x === 1) {
			minWidth = Math.max(minWidth, inner.x + inner.width - rect.x);
		} else if (inner) {
			minWidth = Math.max(minWidth, rect.x + rect.width - inner.x);
		}

		if (inner && this.vector.y === 1) {
			minHeight = Math.max(minHeight, inner.y + inner.height - rect.y);
		} else if (inner) {
			minHeight = Math.max(minHeight, rect.y + rect.height - inner.y);
		}

		const lowest = Math.max(minWidth / rect.width, minHeight / rect.height);
		const highest = Math.min(maxWidth / rect.width, maxHeight / rect.height);

		return Math.min(Math.max(scale, lowest), Math.max(lowest, highest));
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
