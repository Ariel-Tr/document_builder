import { ComponentFixture } from '@angular/core/testing';
import { FillerTestBed } from '../../../testing/model/filler-test-bed.model';
import { TestFile } from '../../../testing/model/test-file.model';
import { FillerInputSheetComponent } from './filler-input-sheet.component';

describe('FillerInputSheetComponent', () => {
	let bed: FillerTestBed;
	let fixture: ComponentFixture<FillerInputSheetComponent>;
	let host: HTMLElement;

	beforeEach(async () => {
		bed = FillerTestBed.create();
		await bed.saveTemplate([
			bed.element('boundField', {
				id: 'name',
				label: 'Client',
				props: { path: 'name', editable: true },
			}),
			bed.element('date', { id: 'date', props: { source: 'filler' } }),
			bed.element('image', { id: 'photo', props: { source: 'filler' } }),
		]);
		await bed.open({ data: { name: 'Ada' } });
		fixture = await bed.render(FillerInputSheetComponent);
		host = fixture.nativeElement;
	});

	async function open(id: string): Promise<void> {
		fixture.componentRef.setInput('element', bed.find(id));
		await fixture.whenStable();
	}

	function find<T extends Element>(selector: string): T {
		const found = host.querySelector<T>(selector);

		if (!found) {
			throw new Error(`Expected ${selector}.`);
		}

		return found;
	}

	it('is closed without an element', () => {
		expect(find('dialog').hasAttribute('open')).toBe(false);
	});

	it('edits a field under its label', async () => {
		await open('name');
		const textarea = find<HTMLTextAreaElement>('textarea');

		expect(find('dialog').hasAttribute('open')).toBe(true);
		expect(find('h2').textContent).toBe('Client');
		expect(textarea.value).toBe('Ada');

		textarea.value = 'Grace';
		textarea.dispatchEvent(new Event('input'));

		expect(bed.session.input('name')).toEqual({ kind: 'text', value: 'Grace' });
	});

	it('names an unlabelled element by its type', async () => {
		await open('date');

		expect(find('h2').textContent).toBe('Date');
	});

	it('sets a date', async () => {
		await open('date');
		const input = find<HTMLInputElement>('input[type="date"]');

		input.value = '2026-12-23';
		input.dispatchEvent(new Event('change'));

		expect(bed.session.input('date')).toEqual({ kind: 'date', value: '2026-12-23' });
	});

	it('keeps a refused date out of the input and says why', async () => {
		await open('date');
		const input = find<HTMLInputElement>('input[type="date"]');

		input.value = '11520-02-07';
		input.dispatchEvent(new Event('change'));
		await fixture.whenStable();

		expect(input.value).toBe('');
		expect(host.querySelector('[role=alert]')?.textContent).toBe(
			"That date can't be used. Check that the year has four digits.",
		);
	});

	it('adds and removes an image, and shows refused files', async () => {
		await open('photo');
		const file = find<HTMLInputElement>('input[type="file"]');

		Object.defineProperty(file, 'files', {
			value: [TestFile.of('pdf', 'scan.pdf', 'application/pdf')],
			configurable: true,
		});
		file.dispatchEvent(new Event('change'));
		await vi.waitFor(() => expect(bed.overlay.notices()).toHaveLength(1));
		await fixture.whenStable();

		expect(find('[role="alert"]').textContent).toContain('scan.pdf');

		Object.defineProperty(file, 'files', {
			value: [TestFile.of('png', 'me.png', 'image/png')],
			configurable: true,
		});
		file.dispatchEvent(new Event('change'));
		await vi.waitFor(() => expect(bed.session.input('photo')).not.toBeNull());
		await fixture.whenStable();

		[...host.querySelectorAll('button')]
			.find((button) => button.textContent?.includes('Remove image'))
			?.click();

		expect(bed.session.input('photo')).toBeNull();
	});

	it('closes on Done', async () => {
		await open('name');
		const closed = vi.fn();

		fixture.componentInstance.closed.subscribe(closed);
		[...host.querySelectorAll('button')]
			.find((button) => button.textContent?.trim() === 'Done')
			?.click();

		expect(closed).toHaveBeenCalled();
	});
});
