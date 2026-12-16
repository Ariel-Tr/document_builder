import { DocumentElement } from '../../elements/model/document-element.model';
import { PAGE_SIZES } from '../data/page-sizes.data';
import { IPageData } from '../interfaces/page-data.interface';
import { IPageDimensions } from '../interfaces/page-dimensions.interface';
import { IPageInit } from '../interfaces/page-init.interface';
import { IRemovedElement } from '../interfaces/removed-element.interface';
import { PageFormat } from '../types/page-format.type';
import { PageOrientation } from '../types/page-orientation.type';
import { DuplicateIdError } from './duplicate-id-error.model';

/** One page of a template. Its elements are kept in paint order: the first is at the back. */
export class DocumentPage {
	readonly id: string;

	private formatState: PageFormat = 'a4';
	private orientationState: PageOrientation;
	private customSizeState: IPageDimensions | null = null;
	private backgroundState: string | null;
	private readonly elementList: DocumentElement[] = [];

	constructor(init: IPageInit) {
		this.id = init.id;
		this.orientationState = init.orientation ?? 'portrait';
		this.backgroundState = init.backgroundAssetId ?? null;
		this.setFormat(init.format ?? 'a4', init.customSize ?? null);

		for (const element of init.elements ?? []) {
			this.insertElement(element);
		}
	}

	get format(): PageFormat {
		return this.formatState;
	}

	get orientation(): PageOrientation {
		return this.orientationState;
	}

	get customSize(): IPageDimensions | null {
		return this.customSizeState;
	}

	get backgroundAssetId(): string | null {
		return this.backgroundState;
	}

	/** Page size in millimetres. Custom pages keep their own size; orientation applies to A4 and Letter. */
	get dimensions(): IPageDimensions {
		if (this.formatState === 'custom' && this.customSizeState) {
			return this.customSizeState;
		}

		const size = this.standardSize();

		if (this.orientationState === 'landscape') {
			return { widthMm: size.heightMm, heightMm: size.widthMm };
		}

		return size;
	}

	get elements(): readonly DocumentElement[] {
		return this.elementList;
	}

	/** A `custom` format without a valid size falls back to A4. */
	setFormat(format: PageFormat, customSize: IPageDimensions | null = null): void {
		const size = DocumentPage.validSize(customSize);

		if (format === 'custom' && !size) {
			this.formatState = 'a4';
			this.customSizeState = null;

			return;
		}

		this.formatState = format;
		this.customSizeState = size;
	}

	setOrientation(orientation: PageOrientation): void {
		this.orientationState = orientation;
	}

	setBackground(assetId: string | null): void {
		this.backgroundState = assetId;
	}

	findElement(id: string): DocumentElement | undefined {
		return this.elementList.find((element) => element.id === id);
	}

	indexOf(id: string): number {
		return this.elementList.findIndex((element) => element.id === id);
	}

	/** Adds `element` at `index` (default: in front of everything). */
	insertElement(element: DocumentElement, index = this.elementList.length): void {
		if (this.findElement(element.id)) {
			throw new DuplicateIdError(element.id);
		}

		this.elementList.splice(
			DocumentPage.clampIndex(index, this.elementList.length),
			0,
			element,
		);
	}

	removeElement(id: string): IRemovedElement | undefined {
		const index = this.indexOf(id);

		if (index < 0) {
			return undefined;
		}

		const [element] = this.elementList.splice(index, 1);

		return { element, index };
	}

	/** Moves an element in the paint order and returns its previous index (-1 if it isn't on this page). */
	moveElement(id: string, toIndex: number): number {
		const removed = this.removeElement(id);

		if (!removed) {
			return -1;
		}

		this.elementList.splice(
			DocumentPage.clampIndex(toIndex, this.elementList.length),
			0,
			removed.element,
		);

		return removed.index;
	}

	toData(): IPageData {
		return {
			id: this.id,
			format: this.formatState,
			orientation: this.orientationState,
			customSize: this.customSizeState,
			backgroundAssetId: this.backgroundState,
			elements: this.elementList.map((element) => element.toData()),
		};
	}

	private standardSize(): IPageDimensions {
		if (this.formatState === 'letter') {
			return PAGE_SIZES.letter;
		}

		return PAGE_SIZES.a4;
	}

	private static validSize(size: IPageDimensions | null): IPageDimensions | null {
		if (!size) {
			return null;
		}

		const valid = [size.widthMm, size.heightMm].every(
			(value) => Number.isFinite(value) && value > 0,
		);

		if (!valid) {
			return null;
		}

		return { widthMm: size.widthMm, heightMm: size.heightMm };
	}

	private static clampIndex(index: number, length: number): number {
		return Math.min(Math.max(0, Math.trunc(index)), length);
	}
}
