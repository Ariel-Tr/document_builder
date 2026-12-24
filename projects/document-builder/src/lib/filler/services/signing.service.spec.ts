import { TestBed } from '@angular/core/testing';
import {
	IDeviceConfirmationProvider,
	IDeviceConfirmationRecord,
	IDeviceConfirmationRequest,
	SignatureElement,
} from 'document-builder/core';
import { FillerTestBed } from '../../testing/model/filler-test-bed.model';
import { TestSignatureTarget } from '../../testing/model/test-signature-target.model';
import { SignatureDrawing } from '../model/signature-drawing.model';
import { SigningPlan } from '../types/signing-plan.type';

/** A device that confirms, or not, as the test says. */
class TestProvider implements IDeviceConfirmationProvider {
	available = true;
	outcome: 'confirm' | 'cancel' | 'unconfirmed' = 'confirm';
	readonly requests: IDeviceConfirmationRequest[] = [];

	async isAvailable(): Promise<boolean> {
		return this.available;
	}

	async confirm(request: IDeviceConfirmationRequest): Promise<IDeviceConfirmationRecord> {
		this.requests.push(request);

		if (this.outcome === 'cancel') {
			throw new Error('NotAllowedError');
		}

		let status: 'confirmed' | 'unconfirmed' = 'confirmed';

		if (this.outcome === 'unconfirmed') {
			status = 'unconfirmed';
		}

		return { elementId: request.elementId, status, at: '2026-12-23T10:00:00.000Z', proof: {} };
	}
}

describe('SigningService', () => {
	const confirm: SigningPlan = { kind: 'confirm' };

	async function setup(
		confirmation: 'off' | 'preferred' | 'required',
		provider: IDeviceConfirmationProvider | undefined,
		target: TestSignatureTarget = new TestSignatureTarget(),
	): Promise<{ bed: FillerTestBed; signature: SignatureElement }> {
		const bed = FillerTestBed.create({
			config: { deviceConfirmation: provider },
			signatureTarget: () => target,
		});

		await bed.saveTemplate([
			bed.element('signature', {
				id: 'sig',
				required: true,
				color: '#0033aa',
				props: { role: 'Client', confirmation },
			}),
		]);
		await bed.open();

		const signature = bed.find('sig');

		if (!(signature instanceof SignatureElement)) {
			throw new Error('Expected a signature.');
		}

		return { bed, signature };
	}

	function drawing(): SignatureDrawing {
		const result = new SignatureDrawing();

		result.begin({ x: 0.1, y: 0.5 });
		result.extend({ x: 0.9, y: 0.4 });
		result.end();

		return result;
	}

	describe('plan', () => {
		it('signs plainly when confirmation is off', async () => {
			const { bed, signature } = await setup('off', undefined);

			expect(await bed.signing.plan(signature)).toEqual({ kind: 'plain' });
		});

		it('confirms on a device that can', async () => {
			const { bed, signature } = await setup('preferred', new TestProvider());

			expect(await bed.signing.plan(signature)).toEqual(confirm);
		});

		it("signs Preferred as unconfirmed on a device that can't", async () => {
			const provider = new TestProvider();

			provider.available = false;
			const { bed, signature } = await setup('preferred', provider);

			expect(await bed.signing.plan(signature)).toEqual({ kind: 'unconfirmed' });
		});

		it("blocks Required on a device that can't", async () => {
			const provider = new TestProvider();

			provider.available = false;
			const { bed, signature } = await setup('required', provider);

			expect(await bed.signing.plan(signature)).toEqual({
				kind: 'blocked',
				messageKey: 'filler.signature.unavailable',
			});
		});

		it("treats a failing availability check as a device that can't", async () => {
			const provider = new TestProvider();

			vi.spyOn(provider, 'isAvailable').mockRejectedValue(new Error('SecurityError'));
			const { bed, signature } = await setup('preferred', provider);

			expect(await bed.signing.plan(signature)).toEqual({ kind: 'unconfirmed' });
		});

		it('without a provider, signs Preferred as unconfirmed and blocks Required', async () => {
			const preferred = await setup('preferred', undefined);

			expect(await preferred.bed.signing.plan(preferred.signature)).toEqual({
				kind: 'unconfirmed',
			});

			TestBed.resetTestingModule();
			const required = await setup('required', undefined);

			expect(await required.bed.signing.plan(required.signature)).toEqual({
				kind: 'blocked',
				messageKey: 'filler.signature.noProvider',
			});
		});
	});

	describe('sign', () => {
		it('confirms, stores the PNG and records the signature and its confirmation', async () => {
			const provider = new TestProvider();
			const target = new TestSignatureTarget();
			const { bed, signature } = await setup('required', provider, target);

			expect(await bed.signing.sign(signature, drawing(), confirm)).toBeNull();

			const document = bed.document;
			const upload = bed.assets.uploads[0];

			expect(provider.requests).toEqual([
				{ documentId: document.id, elementId: 'sig', role: 'Client' },
			]);
			expect(upload.name).toBe('signature.png');
			expect(upload.file.type).toBe('image/png');
			expect(target.canvas.strokeStyle).toBe('#0033aa');
			expect(bed.session.input('sig')).toMatchObject({
				kind: 'signature',
				assetId: 'asset-1',
			});
			expect(document.toData().confirmations).toEqual([
				expect.objectContaining({ elementId: 'sig', status: 'confirmed' }),
			]);
			expect(bed.session.problems()).toEqual([]);
		});

		it('keeps nothing when the signer cancels the confirmation', async () => {
			const provider = new TestProvider();

			provider.outcome = 'cancel';
			const { bed, signature } = await setup('preferred', provider);

			expect(await bed.signing.sign(signature, drawing(), confirm)).toBe(
				'filler.signature.confirmFailed',
			);
			expect(bed.assets.uploads).toEqual([]);
			expect(bed.session.input('sig')).toBeNull();
		});

		it('keeps nothing when the provider reports a failed confirmation', async () => {
			const provider = new TestProvider();

			provider.outcome = 'unconfirmed';
			const { bed, signature } = await setup('required', provider);

			expect(await bed.signing.sign(signature, drawing(), confirm)).toBe(
				'filler.signature.confirmFailed',
			);
			expect(bed.session.input('sig')).toBeNull();
		});

		it("records a Preferred signature as unconfirmed on a device that can't confirm", async () => {
			const { bed, signature } = await setup('preferred', undefined);

			await bed.signing.sign(signature, drawing(), { kind: 'unconfirmed' });

			expect(bed.document.toData().confirmations).toEqual([
				expect.objectContaining({ elementId: 'sig', status: 'unconfirmed', proof: null }),
			]);
		});

		it('records no confirmation when confirmation is off', async () => {
			const { bed, signature } = await setup('off', undefined);

			await bed.signing.sign(signature, drawing(), { kind: 'plain' });

			expect(bed.session.input('sig')).not.toBeNull();
			expect(bed.document.toData().confirmations).toEqual([]);
		});

		it('replaces an earlier signature and drops its confirmation', async () => {
			const { bed, signature } = await setup('preferred', new TestProvider());

			await bed.signing.sign(signature, drawing(), confirm);
			await bed.signing.sign(signature, drawing(), { kind: 'plain' });

			expect(bed.session.input('sig')).toMatchObject({ assetId: 'asset-2' });
			expect(bed.document.toData().confirmations).toEqual([]);
		});

		it('refuses a blocked plan, an empty drawing and a missing asset store', async () => {
			const blocked = await setup('required', undefined);

			expect(
				await blocked.bed.signing.sign(blocked.signature, drawing(), {
					kind: 'blocked',
					messageKey: 'filler.signature.noProvider',
				}),
			).toBe('filler.signature.noProvider');
			expect(
				await blocked.bed.signing.sign(blocked.signature, new SignatureDrawing(), {
					kind: 'plain',
				}),
			).toBe('filler.signature.empty');

			TestBed.resetTestingModule();
			const bed = FillerTestBed.create({ config: { assetStore: undefined } });

			await bed.saveTemplate([bed.element('signature', { id: 'sig' })]);
			await bed.open();
			const signature = bed.find('sig');

			if (!(signature instanceof SignatureElement)) {
				throw new Error('Expected a signature.');
			}

			expect(bed.signing.canStore).toBe(false);
			expect(await bed.signing.sign(signature, drawing(), { kind: 'plain' })).toBe(
				'filler.signature.needsStore',
			);
		});

		it("reports an image the browser couldn't make, and a failed upload", async () => {
			const target = new TestSignatureTarget();

			target.makesBlob = false;
			const { bed, signature } = await setup('off', undefined, target);

			expect(await bed.signing.sign(signature, drawing(), { kind: 'plain' })).toBe(
				'filler.signature.imageFailed',
			);

			target.makesBlob = true;
			vi.spyOn(bed.assets, 'upload').mockRejectedValue(new Error('offline'));

			expect(await bed.signing.sign(signature, drawing(), { kind: 'plain' })).toBe(
				'filler.signature.uploadFailed',
			);
			expect(bed.session.input('sig')).toBeNull();
		});
	});
});
