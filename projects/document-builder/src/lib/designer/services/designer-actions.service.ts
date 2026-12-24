import { inject, Injectable } from '@angular/core';
import {
	AddElementCommand,
	AddPageCommand,
	AddWatermarkCommand,
	Box,
	Command,
	CompositeCommand,
	DocumentElement,
	DocumentPage,
	DocumentTemplate,
	IElementCommon,
	IElementInit,
	IFieldDefinition,
	IPagePatch,
	ITemplateSettingsPatch,
	MovePageCommand,
	PropertyValue,
	RandomIdGenerator,
	RemoveElementCommand,
	RemovePageCommand,
	RemoveWatermarkCommand,
	ReorderElementCommand,
	UpdateElementCommand,
	UpdatePageCommand,
	UpdateTemplateCommand,
	WatermarkElement,
} from 'document-builder/core';
import { ElementCatalogService } from '../../elements/services/element-catalog.service';
import { DESIGNER_DEFAULTS } from '../data/designer-defaults.data';
import { IFieldElement } from '../interfaces/field-element.interface';
import { IGenerateResult } from '../interfaces/generate-result.interface';
import { IInteractionResult } from '../../shared/interfaces/interaction-result.interface';
import { IPoint } from '../../shared/interfaces/point.interface';
import { IRect } from '../../shared/interfaces/rect.interface';
import { IStackSpot } from '../interfaces/stack-spot.interface';
import { ElementSpot } from '../model/element-spot.model';
import { FieldLayoutPlanner } from '../model/field-layout-planner.model';
import { PageGeometry } from '../../shared/model/page-geometry.model';
import { PaletteItem } from '../types/palette-item.type';
import { DesignerSchemaService } from './designer-schema.service';
import { DesignerSelectionService } from './designer-selection.service';
import { DesignerViewportService } from './designer-viewport.service';
import { TemplateEditorService } from './template-editor.service';

/**
 * Every change the designer makes, each as a command so it can be undone. Components
 * call these methods; none of them change the template directly.
 */
@Injectable()
export class DesignerActionsService {
	private readonly editor = inject(TemplateEditorService);
	private readonly selection = inject(DesignerSelectionService);
	private readonly catalog = inject(ElementCatalogService);
	private readonly schema = inject(DesignerSchemaService);
	private readonly viewport = inject(DesignerViewportService);
	private readonly ids = new RandomIdGenerator();

	/**
	 * Adds an element. With `centre` (in mm) it's centred there on `pageId`. Otherwise it
	 * stacks below the lowest element on the active page, continuing on the next page and
	 * adding one when the page is full (DESIGN.md §8). Watermarks go on the template.
	 */
	addElement(
		type: string,
		pageId: string | null = null,
		centre: IPoint | null = null,
		init: IElementInit = {},
	): DocumentElement | null {
		const template = this.editor.template();
		const page = template?.findPage(pageId ?? this.selection.activePageId() ?? '');

		if (!template || !page) {
			return null;
		}

		const element = this.catalog.registry.create(type, init);

		if (centre) {
			const geometry = PageGeometry.of(page);
			const placed = ElementSpot.dropped(
				geometry.toRect(element.box),
				centre,
				geometry,
				this.viewport.grid(),
			);

			element.updateCommon({ box: geometry.toBox(placed) });
		}

		if (element instanceof WatermarkElement) {
			this.run([new AddWatermarkCommand(template, element)]);
			this.selectAdded(element, page.id);

			return element;
		}

		const commands: Command[] = [];
		let target = page;

		if (!centre) {
			const spot = this.nextSpot(template, page, element);

			if (spot) {
				element.updateCommon({ box: spot.box });
				commands.push(...spot.commands);
				target = spot.page;
			}
		}

		commands.push(new AddElementCommand(template, target.id, element));
		this.run(commands, 'command.addElement');
		this.selectAdded(element, target.id);

		return element;
	}

	/** Adds a palette item: an element type, or the element that shows a data field. */
	addItem(
		item: PaletteItem,
		pageId: string | null = null,
		centre: IPoint | null = null,
	): DocumentElement | null {
		if (item.kind === 'field') {
			return this.addField(item.field, pageId, centre);
		}

		return this.addElement(item.type, pageId, centre);
	}

	/** A new element for `item`, not on the template: what adding it would add. */
	createItem(item: PaletteItem): DocumentElement {
		if (item.kind === 'field') {
			const { type, props } = DesignerActionsService.elementFor(item.field);

			return this.catalog.registry.create(type, { label: item.field.label, props });
		}

		return this.catalog.registry.create(item.type);
	}

	/** Adds the element that shows `field`: a date, an image or a data field. */
	addField(
		field: IFieldDefinition,
		pageId: string | null = null,
		centre: IPoint | null = null,
	): DocumentElement | null {
		const { type, props } = DesignerActionsService.elementFor(field);

		return this.addElement(type, pageId, centre, { label: field.label, props });
	}

	deleteSelection(): void {
		const template = this.editor.template();

		if (!template) {
			return;
		}

		const commands = this.selection.elements().map((element) => {
			if (element instanceof WatermarkElement) {
				return new RemoveWatermarkCommand(template, element.id);
			}

			return new RemoveElementCommand(template, element.id);
		});

		this.run(commands);
		this.selection.clear();
	}

	duplicateSelection(): void {
		const template = this.editor.template();

		if (!template) {
			return;
		}

		const copies: DocumentElement[] = [];
		const commands = this.selection.elements().map((element) => {
			const copy = this.catalog.registry.duplicate(element);
			const geometry = this.geometryOf(element);
			const rect = geometry.toRect(element.box);
			const offset = DESIGNER_DEFAULTS.duplicateOffsetMm;
			const moved = { ...rect, x: rect.x + offset, y: rect.y + offset };

			// The copy shares the original's movable area, so it stays inside it too.
			copy.updateCommon({
				box: geometry.toBox(PageGeometry.fit(moved, geometry.boundsOf(element.common))),
			});
			copies.push(copy);

			return this.addCommand(template, element, copy);
		});

		this.run(commands);
		this.selection.set(copies.map((copy) => copy.id));
	}

	/** Moves the selected elements one step towards the front (`1`) or the back (`-1`). */
	reorder(direction: 1 | -1): void {
		const template = this.editor.template();

		if (!template) {
			return;
		}

		const commands: Command[] = [];
		const located = this.selection
			.ids()
			.map((id) => template.findElement(id))
			.filter((location) => location !== undefined)
			.sort((a, b) => direction * (b.index - a.index));

		for (const location of located) {
			const target = location.index + direction;

			if (target >= 0 && target < location.page.elements.length) {
				commands.push(
					new ReorderElementCommand(location.page, location.element.id, target),
				);
			}
		}

		this.run(commands, 'command.reorderElement');
	}

	/**
	 * Moves the selection by `dx` and `dy` mm, each element staying inside its bounds.
	 * Repeated presses merge until `seal()`.
	 */
	nudge(dx: number, dy: number): void {
		this.run(
			this.selection.elements().map((element) => {
				const geometry = this.geometryOf(element);
				const rect = geometry.toRect(element.box);
				const moved = PageGeometry.fit(
					{ ...rect, x: rect.x + dx, y: rect.y + dy },
					geometry.boundsOf(element.common),
				);

				return new UpdateElementCommand(
					element,
					{ common: { box: geometry.toBox(moved) } },
					'keyboard:nudge',
				);
			}),
		);
	}

	/** Grows or shrinks the selection by `dx` and `dy` mm, keeping the top-left corner. */
	resizeBy(dx: number, dy: number): void {
		const min = DESIGNER_DEFAULTS.minSizeMm;

		this.run(
			this.selection.elements().map((element) => {
				const geometry = this.geometryOf(element);
				const rect = geometry.toRect(element.box);
				const bounds = geometry.boundsOf(element.common);
				const resized = {
					...rect,
					width: Math.min(
						bounds.x + bounds.width - rect.x,
						Math.max(min, rect.width + dx),
					),
					height: Math.min(
						bounds.y + bounds.height - rect.y,
						Math.max(min, rect.height + dy),
					),
				};

				return new UpdateElementCommand(
					element,
					{ common: { box: geometry.toBox(resized) } },
					'keyboard:resize',
				);
			}),
		);
	}

	/** Applies a pointer interaction to element boxes, or to movable areas with `area`. */
	applyInteraction(result: IInteractionResult, gesture: string, area = false): void {
		const commands: Command[] = [];

		for (const change of result.changes) {
			const element = this.editor.findElement(change.id);

			if (!element) {
				continue;
			}

			let common: Partial<IElementCommon> = { box: change.box, rotation: change.rotation };

			if (area) {
				common = { movableArea: change.box };
			}

			commands.push(new UpdateElementCommand(element, { common }, gesture));
		}

		this.run(commands);
	}

	/**
	 * Changes common state. Letting the filler move an element grows its movable area to
	 * hold the element, when the area was set before and no longer does.
	 */
	updateCommon(
		element: DocumentElement,
		common: Partial<IElementCommon>,
		gesture: string | null = null,
	): void {
		let patch = common;
		const area = element.common.movableArea;

		if (common.fillerMovable === true && area !== null) {
			const geometry = this.geometryOf(element);
			const rect = geometry.toRect(element.box);
			const areaRect = geometry.toRect(area);

			if (!PageGeometry.contains(areaRect, rect)) {
				const grown = PageGeometry.union([areaRect, rect]);
				patch = { ...common, movableArea: geometry.toBox(grown) };
			}
		}

		this.run([new UpdateElementCommand(element, { common: patch }, gesture)]);
	}

	/**
	 * Changes type-specific props. A change that shows a property still at its default
	 * also sets that property's shown value, in the same undo step (a border style gets
	 * a 1 pt width).
	 */
	updateProps(
		element: DocumentElement,
		props: Readonly<Record<string, PropertyValue>>,
		gesture: string | null = null,
	): void {
		const patch = element.schema.withShownValues(element.props, props);

		this.run([new UpdateElementCommand(element, { props: patch }, gesture)]);
	}

	/** Sets part of an element's position or size, in mm, keeping it inside its bounds. */
	updateRect(
		element: DocumentElement,
		rect: Partial<IRect>,
		gesture: string | null = null,
	): void {
		const geometry = this.geometryOf(element);
		const next = PageGeometry.fit(
			{ ...geometry.toRect(element.box), ...rect },
			geometry.boundsOf(element.common),
		);

		this.updateCommon(element, { box: geometry.toBox(next) }, gesture);
	}

	seal(): void {
		this.editor.seal();
	}

	/** Adds a page after `afterPageId` (or at the end), with the same size as that page. */
	addPage(afterPageId: string | null = null): void {
		const template = this.editor.template();

		if (!template || !template.canAddPages(1, this.editor.hostPageLimit)) {
			return;
		}

		let index = template.pages.length - 1;

		if (afterPageId) {
			index = template.pageIndex(afterPageId);
		}

		const page = this.pageLike(template.pages[index]);

		this.run([new AddPageCommand(template, page, index + 1, this.editor.hostPageLimit)]);
		this.selection.activatePage(page.id);
	}

	removePage(pageId: string): void {
		const template = this.editor.template();

		if (template && template.pages.length > 1) {
			this.run([new RemovePageCommand(template, pageId)]);
		}
	}

	movePage(pageId: string, direction: 1 | -1): void {
		const template = this.editor.template();

		if (!template) {
			return;
		}

		const target = template.pageIndex(pageId) + direction;

		if (target >= 0 && target < template.pages.length) {
			this.run([new MovePageCommand(template, pageId, target)]);
		}
	}

	updatePage(pageId: string, patch: IPagePatch): void {
		const page = this.editor.template()?.findPage(pageId);

		if (page) {
			this.run([new UpdatePageCommand(page, patch)]);
		}
	}

	updateTemplate(patch: ITemplateSettingsPatch): void {
		const template = this.editor.template();

		if (template) {
			this.run([new UpdateTemplateCommand(template, patch)]);
		}
	}

	/**
	 * Places a label and a value for every schema field not on the template yet, below the
	 * lowest element on the last page, adding pages up to the page limit. One undo step.
	 */
	generateFromData(): IGenerateResult {
		const template = this.editor.template();

		if (!template) {
			return { added: 0, skipped: [] };
		}

		const used = new Set(template.boundPaths());
		const fields = this.schema.fields().filter((field) => !used.has(field.path));
		const last = template.pages[template.pages.length - 1];
		const geometry = PageGeometry.of(last);
		const plan = new FieldLayoutPlanner(geometry).plan(fields, this.lowestBottom(last));
		const allowed = this.pagesAllowed(template);
		const placed = plan.filter((placement) => placement.page <= allowed);
		const pagesNeeded = Math.max(0, ...placed.map((placement) => placement.page));
		const pageIds = [last.id];
		const commands: Command[] = [];

		for (let offset = 1; offset <= pagesNeeded; offset++) {
			const page = this.pageLike(last);

			pageIds.push(page.id);
			commands.push(
				new AddPageCommand(
					template,
					page,
					template.pages.length - 1 + offset,
					this.editor.hostPageLimit,
				),
			);
		}

		for (const placement of placed) {
			const pageId = pageIds[placement.page];
			const { type, props } = DesignerActionsService.elementFor(placement.field);
			const label = this.catalog.registry.create('text', {
				box: geometry.toBox(placement.label),
				label: placement.field.label,
				props: { text: placement.field.label },
			});
			const value = this.catalog.registry.create(type, {
				box: geometry.toBox(placement.value),
				label: placement.field.label,
				props,
			});

			commands.push(new AddElementCommand(template, pageId, label));
			commands.push(new AddElementCommand(template, pageId, value));
		}

		if (commands.length > 0) {
			this.editor.execute(new CompositeCommand(commands, 'command.generateFromData'));
			this.editor.seal();
		}

		return {
			added: placed.length,
			skipped: plan.filter((placement) => placement.page > allowed).map((item) => item.field),
		};
	}

	/** The element type and props that show `field`. */
	static elementFor(field: IFieldDefinition): IFieldElement {
		switch (field.type) {
			case 'date':
				return { type: 'date', props: { source: 'data', path: field.path } };
			case 'imageUrl':
				return { type: 'image', props: { source: 'data', path: field.path } };
			case 'number':
				return { type: 'boundField', props: { path: field.path, format: 'number' } };
			case 'currency':
				return {
					type: 'boundField',
					props: { path: field.path, format: 'currency', currency: field.currency ?? '' },
				};
			default:
				return { type: 'boundField', props: { path: field.path } };
		}
	}

	/**
	 * Where a clicked item stacks: on `from` or a later page, or on a new page at the end
	 * when they're full and the page limit allows. `null` when there's no room anywhere.
	 */
	private nextSpot(
		template: DocumentTemplate,
		from: DocumentPage,
		element: DocumentElement,
	): IStackSpot | null {
		for (const page of template.pages.slice(template.pageIndex(from.id))) {
			const box = DesignerActionsService.stackedBox(page, element);

			if (box) {
				return { page, box, commands: [] };
			}
		}

		if (!template.canAddPages(1, this.editor.hostPageLimit)) {
			return null;
		}

		const page = this.pageLike(template.pages[template.pages.length - 1]);
		const box = DesignerActionsService.stackedBox(page, element);

		if (!box) {
			return null;
		}

		return {
			page,
			box,
			commands: [
				new AddPageCommand(
					template,
					page,
					template.pages.length,
					this.editor.hostPageLimit,
				),
			],
		};
	}

	private static stackedBox(page: DocumentPage, element: DocumentElement): Box | null {
		const geometry = PageGeometry.of(page);
		const rect = ElementSpot.stacked(
			geometry.toRect(element.box),
			page.elements.map((other) => geometry.toRect(other.box)),
			geometry,
			DESIGNER_DEFAULTS.pageMarginMm,
			DESIGNER_DEFAULTS.stackGapMm,
		);

		if (!rect) {
			return null;
		}

		return geometry.toBox(rect);
	}

	/** A new empty page with the same size as `reference`. */
	private pageLike(reference: DocumentPage): DocumentPage {
		return new DocumentPage({
			id: this.ids.next(),
			format: reference.format,
			orientation: reference.orientation,
			customSize: reference.customSize,
		});
	}

	private selectAdded(element: DocumentElement, pageId: string): void {
		this.selection.set([element.id]);
		this.selection.activatePage(pageId);
		this.selection.reveal(element.id);
	}

	/** How many pages can still be added; a large number when there's no limit. */
	private pagesAllowed(template: DocumentTemplate): number {
		const limit = template.effectivePageLimit(this.editor.hostPageLimit);

		if (limit === null) {
			return Number.MAX_SAFE_INTEGER;
		}

		return Math.max(0, limit - template.pages.length);
	}

	private lowestBottom(page: DocumentPage): number | null {
		if (page.elements.length === 0) {
			return null;
		}

		const geometry = PageGeometry.of(page);

		return Math.max(
			...page.elements.map((element) => {
				const rect = geometry.toRect(element.box);

				return rect.y + rect.height;
			}),
		);
	}

	/** Geometry of the element's page; watermarks use the active page. */
	private geometryOf(element: DocumentElement): PageGeometry {
		const template = this.editor.template();
		const pageId = this.editor.pageOf(element.id) ?? this.selection.activePageId() ?? '';
		const page = template?.findPage(pageId) ?? template?.pages[0];

		if (!page) {
			return new PageGeometry(210, 297);
		}

		return PageGeometry.of(page);
	}

	private addCommand(
		template: DocumentTemplate,
		original: DocumentElement,
		copy: DocumentElement,
	): Command {
		if (copy instanceof WatermarkElement) {
			return new AddWatermarkCommand(template, copy);
		}

		const location = template.findElement(original.id);

		return new AddElementCommand(
			template,
			location?.page.id ?? '',
			copy,
			(location?.index ?? 0) + 1,
		);
	}

	private run(commands: readonly Command[], labelKey?: string): void {
		if (commands.length === 0) {
			return;
		}

		if (commands.length === 1) {
			this.editor.execute(commands[0]);

			return;
		}

		this.editor.execute(new CompositeCommand(commands, labelKey));
	}
}
