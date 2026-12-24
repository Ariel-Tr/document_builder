import { DEMO_CREDENTIAL_KEY } from '../data/demo-credential-key.data';
import { IWebAuthnEnvironment } from '../interfaces/web-authn-environment.interface';
import { CredentialAccess } from '../types/credential-access.type';
import { BrowserDeviceConfirmation } from './browser-device-confirmation.model';

describe('BrowserDeviceConfirmation', () => {
	const request = { documentId: 'doc', elementId: 'sig', role: 'Client' };

	function bytes(...values: number[]): ArrayBuffer {
		return new Uint8Array(values).buffer;
	}

	/** A credential as the device returns it; the provider reads only these parts. */
	function credential(response: object): Credential {
		const value = { id: 'AQID', type: 'public-key', rawId: bytes(1, 2, 3), response };

		return value;
	}

	function setup(
		credentials: CredentialAccess | null,
		available = true,
	): { provider: BrowserDeviceConfirmation; stored: Map<string, string> } {
		const stored = new Map<string, string>();
		const environment: IWebAuthnEnvironment = {
			credentials,
			platformAvailable: async () => available,
			storage: {
				getItem: (key) => stored.get(key) ?? null,
				setItem: (key, value) => stored.set(key, value),
				removeItem: (key) => stored.delete(key),
			},
			random: (length) => new Uint8Array(length),
		};

		return { provider: new BrowserDeviceConfirmation(environment), stored };
	}

	function access(init: Partial<CredentialAccess>): CredentialAccess {
		return {
			create: init.create ?? vi.fn(async () => null),
			get: init.get ?? vi.fn(async () => null),
		};
	}

	it('is available where the device has a platform unlock', async () => {
		expect(await setup(access({})).provider.isAvailable()).toBe(true);
		expect(await setup(access({}), false).provider.isAvailable()).toBe(false);
		expect(await setup(null).provider.isAvailable()).toBe(false);
	});

	it('registers this device on the first confirmation, asking for its unlock', async () => {
		const create = vi.fn(async (_options?: CredentialCreationOptions) => credential({}));
		const { provider, stored } = setup(access({ create }));

		const record = await provider.confirm(request);

		expect(create.mock.calls[0]?.[0]).toMatchObject({
			publicKey: {
				authenticatorSelection: {
					authenticatorAttachment: 'platform',
					userVerification: 'required',
				},
			},
		});
		expect(stored.get(DEMO_CREDENTIAL_KEY)).toBe('AQID');
		expect(record).toMatchObject({
			elementId: 'sig',
			status: 'confirmed',
			proof: { credentialId: 'AQID', registered: true },
		});
	});

	it('asks the registered credential after that', async () => {
		const get = vi.fn(async (_options?: CredentialRequestOptions) =>
			credential({
				authenticatorData: bytes(4),
				clientDataJSON: bytes(5),
				signature: bytes(255, 254),
			}),
		);
		const { provider, stored } = setup(access({ get }));

		stored.set(DEMO_CREDENTIAL_KEY, 'AQID');
		const record = await provider.confirm(request);
		const options = get.mock.calls[0]?.[0]?.publicKey;

		expect(options?.userVerification).toBe('required');
		expect(options?.allowCredentials?.[0]?.id).toEqual(new Uint8Array([1, 2, 3]));
		expect(record.proof).toEqual({
			credentialId: 'AQID',
			authenticatorData: 'BA',
			clientDataJSON: 'BQ',
			signature: '__4',
		});
	});

	it('knows whether this device is registered', async () => {
		const { provider, stored } = setup(access({}));

		expect(provider.isRegistered()).toBe(false);

		stored.set(DEMO_CREDENTIAL_KEY, 'AQID');

		expect(provider.isRegistered()).toBe(true);
	});

	it('registers again after forgetting this device', async () => {
		const create = vi.fn(async (_options?: CredentialCreationOptions) => credential({}));
		const get = vi.fn(async (_options?: CredentialRequestOptions) => credential({}));
		const { provider, stored } = setup(access({ create, get }));

		stored.set(DEMO_CREDENTIAL_KEY, 'OLD');
		provider.forget();

		expect(provider.isRegistered()).toBe(false);

		const record = await provider.confirm(request);

		expect(get).not.toHaveBeenCalled();
		expect(create).toHaveBeenCalledOnce();
		expect(record.proof).toMatchObject({ registered: true });
		expect(stored.get(DEMO_CREDENTIAL_KEY)).toBe('AQID');
	});

	it('fails when the signer cancels', async () => {
		const get = vi.fn(async () => {
			throw new DOMException('Cancelled', 'NotAllowedError');
		});
		const { provider, stored } = setup(access({ get }));

		stored.set(DEMO_CREDENTIAL_KEY, 'AQID');

		await expect(provider.confirm(request)).rejects.toThrow('Cancelled');
	});

	it('fails when the device gives nothing back', async () => {
		const { provider } = setup(access({}));

		await expect(provider.confirm(request)).rejects.toThrow('did not register');
	});

	it('fails without WebAuthn', async () => {
		await expect(setup(null).provider.confirm(request)).rejects.toThrow('no WebAuthn');
	});
});
