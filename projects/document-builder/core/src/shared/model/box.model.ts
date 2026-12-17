import { IBox } from '../interfaces/box.interface';

/** Immutable rectangle in percent of a page. Values are rounded to 4 decimals. */
export class Box implements IBox {
	/** Smallest width or height, in percent. */
	static readonly MIN_SIZE = 0.5;
	/** The whole page. */
	static readonly PAGE = new Box(0, 0, 100, 100);

	readonly x: number;
	readonly y: number;
	readonly width: number;
	readonly height: number;

	constructor(x: number, y: number, width: number, height: number) {
		this.x = Box.round(x, 0);
		this.y = Box.round(y, 0);
		this.width = Math.max(Box.MIN_SIZE, Box.round(width, Box.MIN_SIZE));
		this.height = Math.max(Box.MIN_SIZE, Box.round(height, Box.MIN_SIZE));
	}

	static from(box: IBox): Box {
		if (box instanceof Box) {
			return box;
		}

		return new Box(box.x, box.y, box.width, box.height);
	}

	/** A `Box` from untrusted input, or `null` when it isn't a box with four finite numbers. */
	static parse(value: unknown): Box | null {
		if (typeof value !== 'object' || value === null) {
			return null;
		}

		const { x, y, width, height } = value as Record<string, unknown>;

		if (
			typeof x !== 'number' ||
			typeof y !== 'number' ||
			typeof width !== 'number' ||
			typeof height !== 'number'
		) {
			return null;
		}

		if (![x, y, width, height].every((item) => Number.isFinite(item))) {
			return null;
		}

		return new Box(x, y, width, height);
	}

	get right(): number {
		return this.x + this.width;
	}

	get bottom(): number {
		return this.y + this.height;
	}

	translate(dx: number, dy: number): Box {
		return new Box(this.x + dx, this.y + dy, this.width, this.height);
	}

	withSize(width: number, height: number): Box {
		return new Box(this.x, this.y, width, height);
	}

	/** Moves the box inside `bounds`, shrinking it first if it is larger than `bounds`. */
	clampWithin(bounds: IBox = Box.PAGE): Box {
		const width = Math.min(this.width, bounds.width);
		const height = Math.min(this.height, bounds.height);
		const x = Math.min(Math.max(this.x, bounds.x), bounds.x + bounds.width - width);
		const y = Math.min(Math.max(this.y, bounds.y), bounds.y + bounds.height - height);

		return new Box(x, y, width, height);
	}

	contains(other: IBox): boolean {
		return (
			other.x >= this.x &&
			other.y >= this.y &&
			other.x + other.width <= this.right &&
			other.y + other.height <= this.bottom
		);
	}

	equals(other: IBox): boolean {
		const box = Box.from(other);

		return (
			box.x === this.x &&
			box.y === this.y &&
			box.width === this.width &&
			box.height === this.height
		);
	}

	toJSON(): IBox {
		return { x: this.x, y: this.y, width: this.width, height: this.height };
	}

	private static round(value: number, fallback: number): number {
		if (!Number.isFinite(value)) {
			return fallback;
		}

		return Math.round(value * 10000) / 10000;
	}
}
