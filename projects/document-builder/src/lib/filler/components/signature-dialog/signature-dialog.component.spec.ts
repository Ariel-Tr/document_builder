import { ComponentFixture } from '@angular/core/testing';
import { IDeviceConfirmationProvider, SignatureElement } from 'document-builder/core';
import { FillerTestBed } from '../../../testing/model/filler-test-bed.model';
import { MediaQueryStub } from '../../../testing/model/media-query-stub.model';
import { SignatureDialogComponent } from './signature-dialog.component';

describe('SignatureDialogComponent', () => {
	let bed: FillerTestBed;
	let fixture: ComponentFixture<SignatureDialogComponent>;
	let host: HTMLElement;
	let closed: number;

	async function render(
		options: {
			confirmation?: 'off' | 'preferred' | 'required';
			provider?: IDeviceConfirmationProvider;
			compact?: boolean;
		} = {},
	): Promise<void> {
		bed = FillerTestBed.create({ config: { deviceConfirmation: options.provider } });
		vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
		await bed.saveTemplate([
			bed.element('signature', {
				id: 'sig',
				props: { role: 'Client', confirmation: options.confirmation ?? 'off' },
			}),
		]);
		await bed.open();

		const element = bed.find('sig');

		if (!(element instanceof SignatureElement)) {
			throw new Error('Expected a signature.');
		}

		fixture = await bed.render(SignatureDialogComponent, {
			open: true,
			heading: 'Signature',
			element,
			compact: options.compact ?? false,
		});
		host = fixture.nativeElement;
		closed = 0;
		fixture.componentInstance.closed.subscribe(() => closed++);
		await fixture.whenStable();
	}

	afterEach(() => {
		vi.restoreAllMocks();
		MediaQueryStub.uninstall();
	});

	function button(text: string): HTMLButtonElement {
		const found = [...host.querySelectorAll('button')].find(
			(item) => item.textContent?.trim() === text,
		);

		if (!found) {
			throw new Error(`Expected a "${text}" button.`);
		}

		return found;
	}

	async function draw(): Promise<void> {
		const canvas = host.querySelector('canvas');

		if (!canvas) {
			throw new Error('Expected the pad.');
		}

		vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 300, 100));
		vi.spyOn(canvas, 'setPointerCapture').mockImplementation(() => undefined);

		for (const [type, x] of [
			['pointerdown', 30],
			['pointermove', 200],
			['pointerup', 200],
		] as const) {
			canvas.dispatchEvent(
				new PointerEvent(type, {
					bubbles: true,
					button: 0,
					pointerId: 1,
					clientX: x,
					clientY: 50,
				}),
			);
		}

		await fixture.whenStable();
	}

	it('shows the role and opens empty, so Sign waits for a signature', async () => {
		await render();

		expect(host.textContent).toContain('Client');
		expect(button('Sign').disabled).toBe(true);
		expect(button('Clear').disabled).toBe(true);
	});

	it('signs and closes', async () => {
		await render();
		await draw();

		expect(button('Sign').disabled).toBe(false);

		button('Sign').click();
		await vi.waitFor(() => expect(closed).toBe(1));

		expect(bed.session.input('sig')).toMatchObject({ kind: 'signature' });
	});

	it('clears and undoes strokes', async () => {
		await render();
		await draw();

		button('Undo').click();
		await fixture.whenStable();
		expect(button('Sign').disabled).toBe(true);

		await draw();
		button('Clear').click();
		await fixture.whenStable();
		expect(button('Sign').disabled).toBe(true);
	});

	it('stays open with a message when the device check fails', async () => {
		const provider: IDeviceConfirmationProvider = {
			isAvailable: async () => true,
			confirm: async () => {
				throw new Error('NotAllowedError');
			},
		};

		await render({ confirmation: 'preferred', provider });
		expect(host.textContent).toContain('this device asks you to confirm');

		await draw();
		button('Sign').click();
		await vi.waitFor(() =>
			expect(host.querySelector('[role="alert"]')?.textContent).toContain(
				"couldn't confirm it's you",
			),
		);

		expect(closed).toBe(0);
		expect(bed.session.input('sig')).toBeNull();
	});

	it('explains a Required signature this device cannot sign', async () => {
		await render({ confirmation: 'required' });
		await draw();

		expect(host.querySelector('[role="alert"]')?.textContent).toContain(
			"device confirmation, which isn't set up",
		);
		expect(button('Sign').disabled).toBe(true);
	});

	it('notes a Preferred signature will be unconfirmed', async () => {
		await render({ confirmation: 'preferred' });

		expect(host.textContent).toContain('recorded as unconfirmed');
	});

	it('closes on Cancel', async () => {
		await render();

		button('Cancel').click();

		expect(closed).toBe(1);
	});

	it("fills the screen on a phone and asks to turn it when it can't turn itself", async () => {
		MediaQueryStub.install({ '(orientation: portrait)': true });
		await render({ compact: true });

		expect(host.querySelector('dialog')?.classList).toContain('compact');
		expect(host.textContent).toContain('Turn your phone sideways');
	});

	it('drops the hint once the phone is turned', async () => {
		const media = MediaQueryStub.install({ '(orientation: portrait)': true });

		await render({ compact: true });
		media.set('(orientation: portrait)', false);
		await fixture.whenStable();

		expect(host.textContent).not.toContain('Turn your phone sideways');
	});
});
