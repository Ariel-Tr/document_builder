import { ComponentFixture } from '@angular/core/testing';
import { DocumentElement, IElementInit } from 'document-builder/core';
import { FillerTestBed } from '../../../testing/model/filler-test-bed.model';
import { TestFile } from '../../../testing/model/test-file.model';
import { IFillerGesture } from '../../interfaces/filler-gesture.interface';
import { INudge } from '../../interfaces/nudge.interface';
import { FillerElementComponent } from './filler-element.component';

describe('FillerElementComponent', () => {
	let bed: FillerTestBed;
	let fixture: ComponentFixture<FillerElementComponent>;
	let host: HTMLElement;
	let element: DocumentElement;
	let gestures: IFillerGesture[];
	let nudges: INudge[];

	async function render(
		type: string,
		init: IElementInit,
		options: { editable?: boolean; assets?: boolean; compact?: boolean } = {},
	): Promise<void> {
		let config = {};

		if (options.assets === false) {
			config = { assetStore: undefined };
		}

		bed = FillerTestBed.create({ config });
		await bed.saveTemplate([bed.element(type, { id: 'el', ...init })]);
		await bed.open({ data: { name: 'Ada' } });
		bed.viewport.compact.set(options.compact ?? false);
		element = bed.find('el');
		fixture = await bed.render(FillerElementComponent, {
			element,
			common: element.common,
			props: element.props,
			context: bed.session.context(),
			editable: options.editable ?? true,
		});
		host = fixture.nativeElement;
		gestures = [];
		nudges = [];
		fixture.componentInstance.gestureStart.subscribe((start) => gestures.push(start));
		fixture.componentInstance.nudged.subscribe((nudge) => nudges.push(nudge));
	}

	async function redraw(): Promise<void> {
		fixture.componentRef.setInput('value', bed.session.input(element.id));
		await fixture.whenStable();
	}

	function find<T extends Element>(selector: string): T {
		const found = host.querySelector<T>(selector);

		if (!found) {
			throw new Error(`Expected ${selector}.`);
		}

		return found;
	}

	it('types into an editable field in place, labelled by the element', async () => {
		await render('boundField', { label: 'Client', props: { path: 'name', editable: true } });
		const textarea = find<HTMLTextAreaElement>('textarea');

		expect(textarea.value).toBe('Ada');
		expect(textarea.getAttribute('aria-label')).toBe('Client');

		textarea.value = 'Grace';
		textarea.dispatchEvent(new Event('input'));

		expect(bed.session.input('el')).toEqual({ kind: 'text', value: 'Grace' });
	});

	it('hides the view while the text is being edited', async () => {
		await render('boundField', { props: { path: 'name', editable: true } });

		find('textarea').dispatchEvent(new Event('focus'));
		await fixture.whenStable();

		expect(find('.view').classList).toContain('hidden');
	});

	it('takes a date from the browser date input', async () => {
		await render('date', { required: true, props: { source: 'filler' } });
		const input = find<HTMLInputElement>('input[type="date"]');

		expect(input.getAttribute('aria-required')).toBe('true');

		input.value = '2026-12-23';
		input.dispatchEvent(new Event('change'));

		expect(bed.session.input('el')).toEqual({ kind: 'date', value: '2026-12-23' });
	});

	it('keeps a refused date out of the input and says why', async () => {
		await render('date', { props: { source: 'filler' } });
		const input = find<HTMLInputElement>('input[type="date"]');

		input.value = '11520-02-07';
		input.dispatchEvent(new Event('change'));

		expect(bed.session.input('el')).toBeNull();
		expect(input.value).toBe('');
		expect(bed.overlay.notices()).toEqual([
			"That date can't be used. Check that the year has four digits.",
		]);
	});

	it('uploads a filler image and can remove it again', async () => {
		await render('image', { props: { source: 'filler' } });
		const file = find<HTMLInputElement>('input[type="file"]');

		Object.defineProperty(file, 'files', {
			value: [TestFile.of('png', 'me.png', 'image/png')],
		});
		file.dispatchEvent(new Event('change'));
		await vi.waitFor(() => expect(bed.session.input('el')).not.toBeNull());
		await redraw();

		expect(find('.target').getAttribute('aria-label')).toBe('Image: image chosen. Change it');

		find<HTMLButtonElement>('.remove').click();

		expect(bed.session.input('el')).toBeNull();
	});

	it('shows why a refused image was refused', async () => {
		await render('image', { props: { source: 'filler' } });
		const file = find<HTMLInputElement>('input[type="file"]');

		Object.defineProperty(file, 'files', {
			value: [TestFile.of('pdf', 'scan.pdf', 'application/pdf')],
		});
		file.dispatchEvent(new Event('change'));

		await vi.waitFor(() =>
			expect(bed.overlay.notices()).toEqual(['Not a PNG, JPG or WebP file: scan.pdf.']),
		);
	});

	it('opens the signing pad for a signature', async () => {
		await render('signature', { label: 'Client signature' });

		find<HTMLButtonElement>('.target').click();

		expect(bed.overlay.signing()?.id).toBe('el');
	});

	it('says in its name whether a signature is signed', async () => {
		await render('signature', { label: 'Client signature' });

		expect(find('.target').getAttribute('aria-label')).toBe('Client signature: sign');

		bed.session.setInput(element, {
			kind: 'signature',
			assetId: 'asset-1',
			signedAt: '2026-12-23T10:00:00Z',
		});
		await redraw();

		expect(find('.target').getAttribute('aria-label')).toBe(
			'Client signature: signed. Sign again',
		);
	});

	it('names an empty image by the words it shows', async () => {
		await render('image', { label: 'Photo', props: { source: 'filler' } });

		expect(find('.target').textContent?.trim()).toBe('Choose image');
		expect(find('.target').getAttribute('aria-label')).toBe('Photo: choose image');
	});

	it('opens the bottom sheet on a phone, except for signatures', async () => {
		await render('date', { props: { source: 'filler' } }, { compact: true });

		expect(host.querySelector('input[type="date"]')).toBeNull();

		expect(find('.target').getAttribute('aria-describedby')).toBe(find('.view').id);

		find<HTMLButtonElement>('.target').click();

		expect(bed.overlay.sheet()?.id).toBe('el');
	});

	it('explains that images and signatures need file storage', async () => {
		await render('signature', { required: true }, { assets: false });

		expect(find('.note').textContent).toContain("the document can't be completed");
		expect(host.querySelector('.target')).toBeNull();
	});

	it('offers nothing to fill once the document is completed', async () => {
		await render(
			'boundField',
			{ fillerMovable: true, props: { path: 'name', editable: true } },
			{ editable: false },
		);

		expect(host.querySelector('textarea')).toBeNull();
		expect(host.querySelector('.grip')).toBeNull();
	});

	it('outlines a required element while it is missing', async () => {
		await render('date', { required: true, props: { source: 'filler' } });
		fixture.componentRef.setInput('missing', true);
		await fixture.whenStable();

		expect(find('.frame').classList).toContain('missing');
	});

	describe('movable', () => {
		beforeEach(async () => {
			await render('text', { label: 'Note', fillerMovable: true });
		});

		it('has a grip and eight resize handles', () => {
			expect(find('.grip').getAttribute('aria-label')).toContain('Move Note');
			expect(host.querySelectorAll('.handle')).toHaveLength(8);
		});

		it('starts a move from the grip or the body, and a resize from a handle', () => {
			const down = (target: Element): void => {
				target.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }));
			};

			down(find('.grip'));
			down(find('.frame'));
			down(find('[data-handle="se"]'));

			expect(gestures.map((gesture) => [gesture.kind, gesture.handle])).toEqual([
				['move', null],
				['move', null],
				['resize', 'se'],
			]);
		});

		it('ignores other mouse buttons', () => {
			find('.grip').dispatchEvent(
				new PointerEvent('pointerdown', { bubbles: true, button: 2 }),
			);

			expect(gestures).toEqual([]);
		});

		it('opens the move and size panel from the grip, and closes it again', async () => {
			const grip = find<HTMLButtonElement>('.grip');

			grip.dispatchEvent(
				new PointerEvent('pointerdown', {
					bubbles: true,
					button: 0,
					clientX: 5,
					clientY: 5,
				}),
			);
			grip.dispatchEvent(
				new MouseEvent('click', { bubbles: true, detail: 1, clientX: 6, clientY: 5 }),
			);
			await fixture.whenStable();

			expect(bed.overlay.adjusting()).toEqual({ element, anchor: grip, label: 'Note' });
			expect(grip.getAttribute('aria-haspopup')).toBe('dialog');
			expect(grip.getAttribute('aria-expanded')).toBe('true');

			grip.click();
			await fixture.whenStable();

			expect(bed.overlay.adjusting()).toBeNull();
			expect(grip.getAttribute('aria-expanded')).toBe('false');
		});

		it("doesn't open the panel at the end of a drag", () => {
			const grip = find<HTMLButtonElement>('.grip');

			grip.dispatchEvent(
				new PointerEvent('pointerdown', {
					bubbles: true,
					button: 0,
					clientX: 5,
					clientY: 5,
				}),
			);
			grip.dispatchEvent(
				new MouseEvent('click', { bubbles: true, detail: 1, clientX: 40, clientY: 5 }),
			);

			expect(bed.overlay.adjusting()).toBeNull();
		});

		it('moves by 1 mm with the arrows, 5 mm with Shift, and resizes with Alt', () => {
			const key = (init: KeyboardEventInit): void => {
				find('.grip').dispatchEvent(
					new KeyboardEvent('keydown', { bubbles: true, ...init }),
				);
			};

			key({ key: 'ArrowRight' });
			key({ key: 'ArrowUp', shiftKey: true });
			key({ key: 'ArrowDown', altKey: true });
			key({ key: 'Enter' });

			expect(nudges).toEqual([
				{ dxMm: 1, dyMm: 0, resize: false },
				{ dxMm: 0, dyMm: -5, resize: false },
				{ dxMm: 0, dyMm: 1, resize: true },
			]);
		});
	});
});
