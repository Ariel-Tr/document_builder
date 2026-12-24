import {
	FilledDocument,
	IDocumentStore,
	IFilledDocumentData,
	MemoryDocumentStore,
} from 'document-builder/core';
import { FillerTestBed } from '../../testing/model/filler-test-bed.model';

describe('FillerSessionService', () => {
	const today = '2026-12-23';

	async function setup(
		options: Parameters<typeof FillerTestBed.create>[0] = {},
	): Promise<FillerTestBed> {
		const bed = FillerTestBed.create(options);

		await bed.saveTemplate([
			bed.element('date', {
				id: 'date',
				required: true,
				props: { source: 'filler' },
			}),
			bed.element('boundField', {
				id: 'name',
				props: { path: 'client.name', editable: true },
			}),
			bed.element('text', {
				id: 'note',
				fillerMovable: true,
				movableArea: { x: 0, y: 0, width: 50, height: 50 },
				box: { x: 10, y: 10, width: 20, height: 10 },
			}),
		]);

		return bed;
	}

	function dateOf(bed: FillerTestBed): ReturnType<FillerTestBed['find']> {
		return bed.find('date');
	}

	afterEach(() => {
		vi.useRealTimers();
	});

	describe('opening', () => {
		it('shows a setup error without a template store', async () => {
			const bed = FillerTestBed.create({ config: { templateStore: undefined } });

			await bed.open();

			expect(bed.session.hasTemplateStore).toBe(false);
			expect(bed.session.error()).toBe('filler.error.noStore');
		});

		it("starts a new document on the template's latest version, with the data", async () => {
			const bed = await setup();

			await bed.saveTemplate([]);
			await bed.open({ data: { client: { name: 'Ada' } } });

			expect(bed.document.templateVersion).toBe(2);
			expect(bed.session.context().resolver.resolve('client.name')).toBe('Ada');
			expect(bed.session.loading()).toBe(false);
		});

		it("never saves on opening, so there's nothing unsaved", async () => {
			const bed = await setup();

			await bed.open();

			expect(await bed.documents.list()).toEqual([]);
			expect(bed.session.hasUnsavedChanges()).toBe(false);
			expect(bed.session.saveStatus()).toBe('idle');
		});

		it('needs a template or a draft', async () => {
			const bed = await setup();

			await bed.open({ templateId: null });

			expect(bed.session.error()).toBe('filler.error.noTemplate');
			expect(bed.session.document()).toBeNull();
		});

		it("reports a template that can't be loaded", async () => {
			const bed = await setup();

			await bed.open({ templateId: 'missing' });

			expect(bed.session.error()).toBe('filler.error.load');
		});

		it('resumes a draft on its own template version and with its own data', async () => {
			const bed = await setup();

			await bed.open({ data: { client: { name: 'Ada' } } });
			bed.session.setInput(dateOf(bed), { kind: 'date', value: today });
			await bed.session.save();
			const id = bed.document.id;

			await bed.saveTemplate([]);
			await bed.open({ documentId: id, data: { client: { name: 'Grace' } } });

			expect(bed.document.id).toBe(id);
			expect(bed.document.templateVersion).toBe(1);
			expect(bed.session.input('date')).toEqual({ kind: 'date', value: today });
			expect(bed.session.context().resolver.resolve('client.name')).toBe('Ada');
		});

		it('prefers a draft the host passes in over one from the store', async () => {
			const bed = await setup();

			await bed.open();
			const passed: IFilledDocumentData = bed.document.toData();

			await bed.open({ document: passed, documentId: 'other' });

			expect(bed.document.id).toBe(passed.id);
		});

		it('explains each draft that fails to open', async () => {
			const bed = await setup();

			await bed.open({ documentId: 'missing' });
			expect(bed.session.error()).toBe('filler.error.documentLoad');

			await bed.open();
			const future = { ...bed.document.toData(), schemaVersion: 99 };

			await bed.open({ document: future });
			expect(bed.session.error()).toBe('filler.error.document');
		});

		it('needs a document store to resume a draft by ID', async () => {
			const bed = await setup({ config: { documentStore: undefined } });

			await bed.open({ documentId: 'doc' });

			expect(bed.session.error()).toBe('filler.error.noDocumentStore');
		});

		it('keeps the last of two opens', async () => {
			const bed = await setup();

			const load = bed.templates.load.bind(bed.templates);
			let release = (): void => undefined;
			const gate = new Promise<void>((resolve) => (release = resolve));

			await bed.saveTemplate([], { id: 'second', name: 'Second' });
			vi.spyOn(bed.templates, 'load').mockImplementation(async (id, version) => {
				if (id === FillerTestBed.TEMPLATE_ID) {
					await gate;
				}

				return load(id, version);
			});

			const first = bed.open();

			await bed.open({ templateId: 'second' });
			release();
			await first;

			expect(bed.session.template()?.id).toBe('second');
			expect(bed.session.loading()).toBe(false);
		});
	});

	describe('filling', () => {
		it('lists what stops Complete and ticks on every change', async () => {
			const bed = await setup();

			await bed.open();
			const before = bed.session.revision();

			expect(bed.session.problems()).toEqual([{ elementId: 'date', reason: 'missing' }]);

			bed.session.setInput(dateOf(bed), { kind: 'date', value: today });

			expect(bed.session.revision()).toBe(before + 1);
			expect(bed.session.problems()).toEqual([]);

			bed.session.clearInput('date');

			expect(bed.session.problems()).toHaveLength(1);
		});

		it('moves a filler-movable element only inside its area', async () => {
			const bed = await setup();

			await bed.open();
			bed.session.moveElement(bed.find('note'), { x: 45, y: 0, width: 20, height: 10 });

			expect(bed.session.boxFor(bed.find('note'))).toEqual({
				x: 30,
				y: 0,
				width: 20,
				height: 10,
			});
		});

		it('nudges a movable element by millimetres, or resizes it, inside its area', async () => {
			const bed = await setup();
			const note = (): ReturnType<FillerTestBed['find']> => bed.find('note');

			await bed.open();
			bed.session.nudge(note(), { dxMm: 1, dyMm: -1, resize: false });

			expect(bed.session.boxFor(note()).x).toBeCloseTo(10 + 100 / 210);
			expect(bed.session.boxFor(note()).y).toBeCloseTo(10 - 100 / 297);

			bed.session.nudge(note(), { dxMm: 2, dyMm: 0, resize: true });

			expect(bed.session.boxFor(note()).width).toBeCloseTo(20 + 200 / 210);

			bed.session.nudge(note(), { dxMm: -500, dyMm: -500, resize: true });

			expect(bed.session.sizeOf(note()).widthMm).toBeCloseTo(2);
			expect(bed.session.sizeOf(note()).heightMm).toBeCloseTo(2);

			bed.session.nudge(note(), { dxMm: 500, dyMm: 0, resize: false });

			expect(bed.session.boxFor(note()).x + bed.session.boxFor(note()).width).toBeCloseTo(50);
		});

		it("doesn't nudge an element the filler can't move", async () => {
			const bed = await setup();

			await bed.open();

			const before = bed.session.revision();

			bed.session.nudge(bed.find('name'), { dxMm: 1, dyMm: 0, resize: false });

			expect(bed.session.revision()).toBe(before);
		});

		it("gives an element's size in millimetres", async () => {
			const bed = await setup();

			await bed.open();

			const size = bed.session.sizeOf(bed.find('note'));

			expect(size.widthMm).toBeCloseTo(42);
			expect(size.heightMm).toBeCloseTo(29.7);
		});
	});

	describe('saving', () => {
		it('saves a second after the last change', async () => {
			vi.useFakeTimers();
			const bed = await setup();
			const saved = vi.fn();

			await bed.open();
			bed.session.onSaved(saved);
			bed.session.setInput(dateOf(bed), { kind: 'date', value: today });
			await vi.advanceTimersByTimeAsync(900);
			bed.session.setInput(dateOf(bed), { kind: 'date', value: '2026-12-24' });
			await vi.advanceTimersByTimeAsync(900);

			expect(await bed.documents.list()).toEqual([]);
			expect(bed.session.hasUnsavedChanges()).toBe(true);

			await vi.advanceTimersByTimeAsync(100);

			expect(await bed.documents.list()).toHaveLength(1);
			expect(saved).toHaveBeenCalledOnce();
			expect(bed.session.saveStatus()).toBe('saved');
			expect(bed.session.hasUnsavedChanges()).toBe(false);
		});

		it('saves at once on request', async () => {
			const bed = await setup();

			await bed.open();
			bed.session.setInput(dateOf(bed), { kind: 'date', value: today });

			const summary = await bed.session.save();

			expect(summary?.status).toBe('draft');
			expect(bed.session.hasUnsavedChanges()).toBe(false);
		});

		it('reports a failed save, and a retry clears it', async () => {
			const store = new MemoryDocumentStore();
			let offline = true;
			const failing: IDocumentStore = {
				save: async (data) => {
					if (offline) {
						throw new Error('offline');
					}

					return store.save(data);
				},
				load: (id) => store.load(id),
				list: () => store.list(),
				delete: (id) => store.delete(id),
			};
			const bed = await setup({ config: { documentStore: failing } });

			await bed.open();
			bed.session.setInput(dateOf(bed), { kind: 'date', value: today });

			expect(await bed.session.save()).toBeNull();
			expect(bed.session.saveStatus()).toBe('failed');
			expect(bed.session.hasUnsavedChanges()).toBe(true);

			offline = false;
			await bed.session.save();

			expect(bed.session.saveStatus()).toBe('saved');
		});

		it('saves once more when a change comes in during a save', async () => {
			const bed = await setup();
			const save = vi.spyOn(bed.documents, 'save');

			await bed.open();
			bed.session.setInput(dateOf(bed), { kind: 'date', value: today });
			const first = bed.session.save();

			bed.session.setInput(dateOf(bed), { kind: 'date', value: '2026-12-24' });
			await bed.session.save();
			await first;
			await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(2));

			const stored = FilledDocument.fromData(await bed.documents.load(bed.document.id));

			expect(stored.input('date')).toEqual({ kind: 'date', value: '2026-12-24' });
		});

		it('keeps changes unsaved without a document store', async () => {
			vi.useFakeTimers();
			const bed = await setup({ config: { documentStore: undefined } });

			await bed.open();
			bed.session.setInput(dateOf(bed), { kind: 'date', value: today });
			await vi.advanceTimersByTimeAsync(2000);

			expect(bed.session.hasDocumentStore).toBe(false);
			expect(await bed.session.save()).toBeNull();
			expect(bed.session.hasUnsavedChanges()).toBe(true);
		});
	});

	describe('completing', () => {
		it("won't complete while something required is missing", async () => {
			const bed = await setup();

			await bed.open();

			expect(await bed.session.complete()).toBeNull();
			expect(bed.session.isCompleted()).toBe(false);
		});

		it('completes, saves and then ignores changes', async () => {
			const bed = await setup();

			await bed.open();
			bed.session.setInput(dateOf(bed), { kind: 'date', value: today });

			const document = await bed.session.complete();

			expect(document?.isCompleted).toBe(true);
			expect(bed.session.completedAt()).not.toBeNull();
			expect(bed.session.problems()).toEqual([]);
			expect((await bed.documents.list())[0].status).toBe('completed');

			bed.session.clearInput('date');

			expect(bed.session.input('date')).not.toBeNull();
			expect(bed.session.hasUnsavedChanges()).toBe(false);
		});

		it('has nothing unsaved after completing without a document store', async () => {
			const bed = await setup({ config: { documentStore: undefined } });

			await bed.open();
			bed.session.setInput(dateOf(bed), { kind: 'date', value: today });
			await bed.session.complete();

			expect(bed.session.hasUnsavedChanges()).toBe(false);
		});

		it('opens a completed draft read-only', async () => {
			const bed = await setup();

			await bed.open();
			bed.session.setInput(dateOf(bed), { kind: 'date', value: today });
			await bed.session.complete();
			const id = bed.document.id;

			await bed.open({ documentId: id });

			expect(bed.session.isCompleted()).toBe(true);
		});
	});
});
