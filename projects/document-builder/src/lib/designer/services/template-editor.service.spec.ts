import { TestBed } from '@angular/core/testing';
import { provideDocumentBuilder } from '../../config/provide-document-builder';
import { DesignerTestBed } from '../../testing/model/designer-test-bed.model';
import { TemplateEditorService } from './template-editor.service';

describe('TemplateEditorService', () => {
	let bed: DesignerTestBed;

	beforeEach(async () => {
		bed = await DesignerTestBed.create();
	});

	it('opens a new blank template with one page and nothing to undo', () => {
		expect(bed.template.pages).toHaveLength(1);
		expect(bed.template.version).toBe(0);
		expect(bed.editor.canUndo()).toBe(false);
		expect(bed.editor.hasUnsavedChanges()).toBe(false);
	});

	it('runs changes as commands that undo and redo, with their labels', () => {
		bed.actions.addElement('text');

		expect(bed.editor.canUndo()).toBe(true);
		expect(bed.editor.undoLabelKey()).toBe('command.addElement');
		expect(bed.editor.hasUnsavedChanges()).toBe(true);

		bed.editor.undo();

		expect(bed.template.elements()).toHaveLength(0);
		expect(bed.editor.canRedo()).toBe(true);
		expect(bed.editor.redoLabelKey()).toBe('command.addElement');

		bed.editor.redo();

		expect(bed.template.elements()).toHaveLength(1);
	});

	it('merges changes of one gesture into one undo step until sealed', () => {
		const element = bed.actions.addElement('text');

		if (!element) {
			throw new Error('Expected an element.');
		}

		bed.editor.seal();
		bed.actions.updateRect(element, { x: 10 }, 'drag');
		bed.actions.updateRect(element, { x: 20 }, 'drag');
		bed.editor.seal();
		bed.editor.undo();

		expect(bed.editor.undoLabelKey()).toBe('command.addElement');
	});

	it('finds elements, watermarks and their pages', () => {
		const text = bed.actions.addElement('text');
		const watermark = bed.actions.addElement('watermark');

		expect(bed.editor.findElement(text?.id ?? '')).toBe(text);
		expect(bed.editor.findElement(watermark?.id ?? '')).toBe(watermark);
		expect(bed.editor.pageOf(text?.id ?? '')).toBe(bed.page().id);
		expect(bed.editor.pageOf(watermark?.id ?? '')).toBeNull();
		expect(bed.editor.findElement('missing')).toBeNull();
	});

	it('saves a version and marks the template saved', async () => {
		bed.actions.addElement('text');
		const info = await bed.editor.save();

		expect(info?.version).toBe(1);
		expect(bed.template.version).toBe(1);
		expect(bed.editor.hasUnsavedChanges()).toBe(false);
		expect(bed.editor.saving()).toBe(false);
	});

	it('keeps changes made while saving unsaved', async () => {
		const saving = bed.editor.save();
		bed.actions.addElement('text');
		await saving;

		expect(bed.editor.hasUnsavedChanges()).toBe(true);
	});

	it('reports a failed save and keeps the changes', async () => {
		vi.spyOn(bed.store, 'save').mockRejectedValueOnce(new Error('offline'));
		bed.actions.addElement('text');

		expect(await bed.editor.save()).toBeNull();
		expect(bed.editor.error()).toBe('designer.error.save');
		expect(bed.editor.hasUnsavedChanges()).toBe(true);
	});

	it('reopens a saved template and lists its versions', async () => {
		bed.actions.addElement('text');
		const first = await bed.editor.save();
		bed.actions.addElement('ellipse');
		await bed.editor.save();

		await bed.editor.open(first?.templateId ?? null);

		expect(bed.template.version).toBe(2);
		expect(bed.template.elements()).toHaveLength(2);
		expect(bed.editor.canUndo()).toBe(false);
		expect((await bed.editor.versions()).map((info) => info.version)).toEqual([1, 2]);
	});

	it('has no versions before the first save', async () => {
		expect(await bed.editor.versions()).toEqual([]);
	});

	it('restores an earlier version as a new one', async () => {
		bed.actions.addElement('text');
		await bed.editor.save();
		bed.actions.addElement('ellipse');
		await bed.editor.save();

		const restored = await bed.editor.restore(1);

		expect(restored?.version).toBe(3);
		expect(bed.template.elements().map((element) => element.type)).toEqual(['text']);
		expect(bed.editor.hasUnsavedChanges()).toBe(false);
	});

	it('reports a template that cannot be loaded', async () => {
		await bed.editor.open('missing');

		expect(bed.editor.error()).toBe('designer.error.load');
		expect(bed.editor.loading()).toBe(false);
	});

	it('needs a template store to open saved templates', async () => {
		TestBed.resetTestingModule();
		TestBed.configureTestingModule({
			providers: [provideDocumentBuilder(), TemplateEditorService],
		});
		const editor = TestBed.inject(TemplateEditorService);

		await editor.open('any');

		expect(editor.hasStore).toBe(false);
		expect(editor.error()).toBe('designer.error.noStore');
	});

	it('takes the page limit from the host and the template', () => {
		TestBed.resetTestingModule();
		TestBed.configureTestingModule({
			providers: [provideDocumentBuilder({ pageLimit: 5 }), TemplateEditorService],
		});
		const editor = TestBed.inject(TemplateEditorService);

		void editor.open(null);

		expect(editor.hostPageLimit).toBe(5);
		expect(editor.pageLimit()).toBe(5);
	});
});
