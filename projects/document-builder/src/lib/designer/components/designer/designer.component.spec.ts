import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
	DocumentElement,
	DocumentTemplate,
	IFieldDefinition,
	MemoryTemplateStore,
	TextElement,
	WatermarkElement,
} from 'document-builder/core';
import { provideDocumentBuilder } from '../../../config/provide-document-builder';
import { ElementCatalogService } from '../../../elements/services/element-catalog.service';
import { DesignerActionsService } from '../../services/designer-actions.service';
import { DesignerSelectionService } from '../../services/designer-selection.service';
import { TemplateEditorService } from '../../services/template-editor.service';
import { DesignerComponent } from './designer.component';

const FIELDS: readonly IFieldDefinition[] = [
	{ path: 'client.name', label: 'Client name', type: 'text', example: 'Ada' },
	{ path: 'invoice.date', label: 'Invoice date', type: 'date', example: '2026-12-17' },
	{ path: 'invoice.total', label: 'Total', type: 'currency', example: 10 },
];

/** The designer's own services, which it provides for itself. */
interface IDesignerHarness {
	readonly fixture: ComponentFixture<DesignerComponent>;
	readonly editor: TemplateEditorService;
	readonly actions: DesignerActionsService;
	readonly selection: DesignerSelectionService;
}

async function createDesigner(templateId: string | null = null): Promise<IDesignerHarness> {
	const fixture = TestBed.createComponent(DesignerComponent);
	fixture.componentRef.setInput('schema', FIELDS);
	fixture.componentRef.setInput('templateId', templateId);
	await fixture.whenStable();
	const injector = fixture.debugElement.injector;

	return {
		fixture,
		editor: injector.get(TemplateEditorService),
		actions: injector.get(DesignerActionsService),
		selection: injector.get(DesignerSelectionService),
	};
}

function templateOf(harness: IDesignerHarness): DocumentTemplate {
	const template = harness.editor.template();

	if (!template) {
		throw new Error('Expected an open template.');
	}

	return template;
}

/** Every element type on the template: page elements and watermarks. */
function typesOf(template: DocumentTemplate): string[] {
	return [...template.elements(), ...template.watermarks].map((element) => element.type).sort();
}

function firstOf<T extends DocumentElement>(
	template: DocumentTemplate,
	kind: abstract new (...args: never[]) => T,
): T {
	const element = [...template.elements(), ...template.watermarks].find(
		(item): item is T => item instanceof kind,
	);

	if (!element) {
		throw new Error('Expected an element of that kind.');
	}

	return element;
}

describe('DesignerComponent', () => {
	let store: MemoryTemplateStore;

	beforeAll(() => {
		// jsdom has no layout: the canvas measures itself and new elements scroll into view.
		globalThis.ResizeObserver ??= class {
			observe(): void {}
			unobserve(): void {}
			disconnect(): void {}
		};
		Element.prototype.scrollIntoView ??= function (): void {};
	});

	beforeEach(() => {
		store = new MemoryTemplateStore();
		TestBed.configureTestingModule({
			providers: [provideDocumentBuilder({ templateStore: store })],
		});
	});

	it('designs, saves, reloads and restores a template with every element type', async () => {
		const designer = await createDesigner();
		const types = TestBed.inject(ElementCatalogService)
			.definitions()
			.map((definition) => definition.type);

		for (const type of types) {
			designer.actions.addElement(type);
		}

		expect(typesOf(templateOf(designer))).toEqual([...types].sort());

		const first = await designer.editor.save();
		expect(first?.version).toBe(1);
		expect(designer.editor.hasUnsavedChanges()).toBe(false);

		designer.selection.select(firstOf(templateOf(designer), TextElement).id);
		designer.actions.deleteSelection();
		expect(designer.editor.hasUnsavedChanges()).toBe(true);
		const second = await designer.editor.save();
		expect(second?.version).toBe(2);

		const reloaded = await createDesigner(first?.templateId ?? null);
		expect(templateOf(reloaded).version).toBe(2);
		expect(typesOf(templateOf(reloaded))).not.toContain('text');

		const restored = await reloaded.editor.restore(1);
		expect(restored?.version).toBe(3);
		expect(typesOf(templateOf(reloaded))).toEqual([...types].sort());
		expect(reloaded.editor.hasUnsavedChanges()).toBe(false);
	});

	it('undoes and redoes every designer action', async () => {
		const designer = await createDesigner();
		const { actions, editor, selection } = designer;

		actions.addElement('text');
		actions.addElement('rectangle');
		actions.addElement('watermark');
		actions.addPage();
		editor.seal();

		const template = (): DocumentTemplate => templateOf(designer);
		const text = (): TextElement => firstOf(template(), TextElement);
		const watermark = (): WatermarkElement => firstOf(template(), WatermarkElement);
		const page = (index: number): string => template().pages[index].id;
		const selectText = (): void => selection.select(text().id);

		const cases: Record<string, () => void> = {
			'add an element': () => actions.addElement('ellipse'),
			'add a data field': () => actions.addField(FIELDS[0]),
			duplicate: () => {
				selectText();
				actions.duplicateSelection();
			},
			delete: () => {
				selectText();
				actions.deleteSelection();
			},
			'change stacking order': () => {
				selectText();
				actions.reorder(1);
			},
			nudge: () => {
				selectText();
				actions.nudge(1, 0);
			},
			'resize with the keyboard': () => {
				selectText();
				actions.resizeBy(1, 1);
			},
			'move with the pointer': () =>
				actions.applyInteraction(
					{
						changes: [{ id: text().id, box: { ...text().box, x: 40 } }],
						guides: [],
					},
					'pointer:test',
				),
			'change common state': () => actions.updateCommon(text(), { opacity: 0.5 }),
			'change a property': () => actions.updateProps(text(), { text: 'Hello' }),
			'set position in mm': () => actions.updateRect(text(), { x: 50 }),
			'change a watermark': () => actions.updateProps(watermark(), { text: 'DRAFT' }),
			'add a page': () => actions.addPage(),
			'move a page': () => actions.movePage(page(0), 1),
			'delete a page': () => actions.removePage(page(1)),
			'change page settings': () => actions.updatePage(page(0), { orientation: 'landscape' }),
			'change template settings': () => actions.updateTemplate({ name: 'Invoice' }),
			'generate from data': () => {
				actions.generateFromData();
			},
		};

		for (const [name, run] of Object.entries(cases)) {
			const before = JSON.stringify(template().toData());
			run();
			editor.seal();
			const after = JSON.stringify(template().toData());

			expect(after, `${name} changes the template`).not.toBe(before);

			editor.undo();
			expect(JSON.stringify(template().toData()), `${name} is undone`).toBe(before);

			editor.redo();
			expect(JSON.stringify(template().toData()), `${name} is redone`).toBe(after);

			editor.undo();
		}
	});

	it('shows an error instead of the designer without a template store', async () => {
		TestBed.resetTestingModule();
		TestBed.configureTestingModule({ providers: [provideDocumentBuilder()] });
		const designer = await createDesigner();
		const host: HTMLElement = designer.fixture.nativeElement;

		expect(host.querySelector('[role="alert"]')?.textContent).toContain('template store');
		expect(host.querySelector('doc-designer-canvas')).toBeNull();
	});
});
