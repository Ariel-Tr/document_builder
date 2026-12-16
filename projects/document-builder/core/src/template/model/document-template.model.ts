import { DocumentElement } from '../../elements/model/document-element.model';
import { WatermarkElement } from '../../elements/model/watermark-element.model';
import { DOCUMENT_SCHEMA_VERSION } from '../../data/document-schema-version.data';
import { IIdGenerator } from '../../shared/interfaces/id-generator.interface';
import { IElementLocation } from '../interfaces/element-location.interface';
import { IRemovedPage } from '../interfaces/removed-page.interface';
import { IRemovedWatermark } from '../interfaces/removed-watermark.interface';
import { ITemplateData } from '../interfaces/template-data.interface';
import { ITemplateInit } from '../interfaces/template-init.interface';
import { DocumentPage } from './document-page.model';
import { DuplicateIdError } from './duplicate-id-error.model';
import { LastPageError } from './last-page-error.model';
import { PageLimitExceededError } from './page-limit-exceeded-error.model';

/** A document template: its pages, their elements, and the watermarks across them. */
export class DocumentTemplate {
	readonly id: string;

	private nameState: string;
	private versionState: number;
	private pageLimitState: number | null = null;
	private readonly pageList: DocumentPage[] = [];
	private readonly watermarkList: WatermarkElement[] = [];

	constructor(init: ITemplateInit) {
		if (init.pages.length === 0) {
			throw new LastPageError();
		}

		this.id = init.id;
		this.nameState = init.name;
		this.versionState = init.version ?? 0;

		// Pages load before the limit is set, so a stored template over its limit still opens.
		for (const page of init.pages) {
			this.insertPage(page);
		}

		this.setPageLimit(init.pageLimit ?? null);

		for (const watermark of init.watermarks ?? []) {
			this.insertWatermark(watermark);
		}
	}

	/** A new, unsaved template with one A4 portrait page. */
	static blank(ids: IIdGenerator, name = ''): DocumentTemplate {
		return new DocumentTemplate({
			id: ids.next(),
			name,
			pages: [new DocumentPage({ id: ids.next() })],
		});
	}

	get name(): string {
		return this.nameState;
	}

	/** The saved version this template was loaded from or last saved as; 0 if never saved. */
	get version(): number {
		return this.versionState;
	}

	get pageLimit(): number | null {
		return this.pageLimitState;
	}

	get pages(): readonly DocumentPage[] {
		return this.pageList;
	}

	get watermarks(): readonly WatermarkElement[] {
		return this.watermarkList;
	}

	rename(name: string): void {
		this.nameState = name;
	}

	/** `null` removes the template's own limit. Otherwise a whole number of at least 1. */
	setPageLimit(limit: number | null): void {
		if (limit !== null && (!Number.isInteger(limit) || limit < 1)) {
			throw new RangeError('A page limit must be a whole number of at least 1.');
		}

		this.pageLimitState = limit;
	}

	/** Records the version a store assigned when it saved this template. */
	markSaved(version: number): void {
		this.versionState = version;
	}

	/** The lower of the host's limit and this template's limit; `null` when neither sets one. */
	effectivePageLimit(hostLimit: number | null): number | null {
		const limits = [hostLimit, this.pageLimitState].filter(
			(limit): limit is number => limit !== null,
		);

		if (limits.length === 0) {
			return null;
		}

		return Math.min(...limits);
	}

	canAddPages(count: number, hostLimit: number | null): boolean {
		const limit = this.effectivePageLimit(hostLimit);

		return limit === null || this.pageList.length + count <= limit;
	}

	findPage(id: string): DocumentPage | undefined {
		return this.pageList.find((page) => page.id === id);
	}

	pageIndex(id: string): number {
		return this.pageList.findIndex((page) => page.id === id);
	}

	/** Throws `PageLimitExceededError` when the page would go over the limit. */
	insertPage(
		page: DocumentPage,
		index = this.pageList.length,
		hostLimit: number | null = null,
	): void {
		if (this.findPage(page.id)) {
			throw new DuplicateIdError(page.id);
		}

		this.assertIdsAvailable([...page.elements.map((element) => element.id)]);

		const limit = this.effectivePageLimit(hostLimit);

		if (limit !== null && !this.canAddPages(1, hostLimit)) {
			throw new PageLimitExceededError(limit);
		}

		this.pageList.splice(DocumentTemplate.clampIndex(index, this.pageList.length), 0, page);
	}

	/** Throws `LastPageError` for the only page. */
	removePage(id: string): IRemovedPage | undefined {
		const index = this.pageIndex(id);

		if (index < 0) {
			return undefined;
		}

		if (this.pageList.length === 1) {
			throw new LastPageError();
		}

		const [page] = this.pageList.splice(index, 1);

		return { page, index };
	}

	/** Returns the page's previous index, or -1 when it isn't in this template. */
	movePage(id: string, toIndex: number): number {
		const index = this.pageIndex(id);

		if (index < 0) {
			return -1;
		}

		const [page] = this.pageList.splice(index, 1);
		this.pageList.splice(DocumentTemplate.clampIndex(toIndex, this.pageList.length), 0, page);

		return index;
	}

	/** Adds `element` to a page. Throws `DuplicateIdError` if the ID is used anywhere in the template. */
	insertElement(pageId: string, element: DocumentElement, index?: number): void {
		const page = this.findPage(pageId);

		if (!page) {
			throw new RangeError(`There is no page "${pageId}".`);
		}

		this.assertIdsAvailable([element.id]);
		page.insertElement(element, index);
	}

	removeElement(id: string): IElementLocation | undefined {
		const location = this.findElement(id);

		if (!location) {
			return undefined;
		}

		location.page.removeElement(id);

		return location;
	}

	findElement(id: string): IElementLocation | undefined {
		for (const page of this.pageList) {
			const index = page.indexOf(id);

			if (index >= 0) {
				return { page, element: page.elements[index], index };
			}
		}

		return undefined;
	}

	/** Every page element, page by page in paint order. Watermarks are not included. */
	elements(): readonly DocumentElement[] {
		return this.pageList.flatMap((page) => page.elements);
	}

	findWatermark(id: string): WatermarkElement | undefined {
		return this.watermarkList.find((watermark) => watermark.id === id);
	}

	insertWatermark(watermark: WatermarkElement, index = this.watermarkList.length): void {
		this.assertIdsAvailable([watermark.id]);

		this.watermarkList.splice(
			DocumentTemplate.clampIndex(index, this.watermarkList.length),
			0,
			watermark,
		);
	}

	removeWatermark(id: string): IRemovedWatermark | undefined {
		const index = this.watermarkList.findIndex((watermark) => watermark.id === id);

		if (index < 0) {
			return undefined;
		}

		const [watermark] = this.watermarkList.splice(index, 1);

		return { watermark, index };
	}

	watermarksFor(pageId: string): readonly WatermarkElement[] {
		return this.watermarkList.filter((watermark) => watermark.appliesTo(pageId));
	}

	/** Every data path the template reads, without duplicates. */
	boundPaths(): readonly string[] {
		const elements = [...this.elements(), ...this.watermarkList];

		return [...new Set(elements.flatMap((element) => element.boundPaths()))];
	}

	toData(): ITemplateData {
		return {
			schemaVersion: DOCUMENT_SCHEMA_VERSION,
			id: this.id,
			name: this.nameState,
			version: this.versionState,
			pageLimit: this.pageLimitState,
			pages: this.pageList.map((page) => page.toData()),
			watermarks: this.watermarkList.map((watermark) => watermark.toData()),
		};
	}

	private assertIdsAvailable(ids: readonly string[]): void {
		const used = new Set([
			...this.elements().map((element) => element.id),
			...this.watermarkList.map((watermark) => watermark.id),
		]);
		const seen = new Set<string>();

		for (const id of ids) {
			if (used.has(id) || seen.has(id)) {
				throw new DuplicateIdError(id);
			}

			seen.add(id);
		}
	}

	private static clampIndex(index: number, length: number): number {
		return Math.min(Math.max(0, Math.trunc(index)), length);
	}
}
