import {
	IDeviceConfirmationProvider,
	IDeviceConfirmationRecord,
	IDeviceConfirmationRequest,
	JsonObject,
} from 'document-builder/core';
import { DEMO_CREDENTIAL_KEY } from '../data/demo-credential-key.data';
import { IWebAuthnEnvironment } from '../interfaces/web-authn-environment.interface';
import { CredentialAccess } from '../types/credential-access.type';

/**
 * The demo's device confirmation: WebAuthn with the device's own unlock (fingerprint,
 * face or PIN), entirely in the browser. The first confirmation registers a credential
 * on this device; later ones ask the device to use it. The challenge is made here, so
 * this is a gate that the signer is at the device, not proof: a real host has its
 * server issue the challenge and verify the result.
 */
export class BrowserDeviceConfirmation implements IDeviceConfirmationProvider {
	static readonly TIMEOUT_MS = 60_000;

	constructor(private readonly environment: IWebAuthnEnvironment) {}

	/** The provider for this browser. */
	static fromBrowser(): BrowserDeviceConfirmation {
		return new BrowserDeviceConfirmation({
			credentials: navigator.credentials ?? null,
			platformAvailable: async () => {
				if (typeof PublicKeyCredential === 'undefined') {
					return false;
				}

				return PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
			},
			storage: localStorage,
			random: (length) => crypto.getRandomValues(new Uint8Array(length)),
		});
	}

	async isAvailable(): Promise<boolean> {
		if (!this.environment.credentials) {
			return false;
		}

		return this.environment.platformAvailable();
	}

	/** Whether this device has registered a credential for the demo. */
	isRegistered(): boolean {
		return this.environment.storage.getItem(DEMO_CREDENTIAL_KEY) !== null;
	}

	/**
	 * Forgets this device's credential, so the next signature registers it again. A cancel
	 * and a credential that no longer exists fail the same way, so the demo can't tell
	 * when to do this itself. The passkey stays in the device's settings.
	 */
	forget(): void {
		this.environment.storage.removeItem(DEMO_CREDENTIAL_KEY);
	}

	async confirm(request: IDeviceConfirmationRequest): Promise<IDeviceConfirmationRecord> {
		const credentials = this.environment.credentials;

		if (!credentials) {
			throw new Error('This browser has no WebAuthn.');
		}

		const stored = this.environment.storage.getItem(DEMO_CREDENTIAL_KEY);
		let proof: JsonObject;

		if (stored) {
			proof = await this.verify(credentials, stored);
		} else {
			proof = await this.register(credentials);
		}

		return {
			elementId: request.elementId,
			status: 'confirmed',
			at: new Date().toISOString(),
			proof,
		};
	}

	/** Registering asks for the device unlock too, so it confirms the first signature. */
	private async register(credentials: CredentialAccess): Promise<JsonObject> {
		const credential = await credentials.create({
			publicKey: {
				challenge: this.environment.random(32),
				rp: { name: 'Document Builder demo' },
				user: {
					id: this.environment.random(16),
					name: 'demo-signer',
					displayName: 'Demo signer',
				},
				pubKeyCredParams: [
					{ type: 'public-key', alg: -7 },
					{ type: 'public-key', alg: -257 },
				],
				authenticatorSelection: {
					authenticatorAttachment: 'platform',
					userVerification: 'required',
					residentKey: 'discouraged',
				},
				timeout: BrowserDeviceConfirmation.TIMEOUT_MS,
			},
		});

		if (!BrowserDeviceConfirmation.isPublicKey(credential)) {
			throw new Error('The device did not register a credential.');
		}

		const id = BrowserDeviceConfirmation.base64Url(credential.rawId);

		this.environment.storage.setItem(DEMO_CREDENTIAL_KEY, id);

		return { credentialId: id, registered: true };
	}

	private async verify(credentials: CredentialAccess, storedId: string): Promise<JsonObject> {
		const credential = await credentials.get({
			publicKey: {
				challenge: this.environment.random(32),
				allowCredentials: [
					{ type: 'public-key', id: BrowserDeviceConfirmation.fromBase64Url(storedId) },
				],
				userVerification: 'required',
				timeout: BrowserDeviceConfirmation.TIMEOUT_MS,
			},
		});

		if (
			!BrowserDeviceConfirmation.isPublicKey(credential) ||
			!BrowserDeviceConfirmation.isAssertion(credential.response)
		) {
			throw new Error('The device did not confirm.');
		}

		const response = credential.response;

		return {
			credentialId: storedId,
			authenticatorData: BrowserDeviceConfirmation.base64Url(response.authenticatorData),
			clientDataJSON: BrowserDeviceConfirmation.base64Url(response.clientDataJSON),
			signature: BrowserDeviceConfirmation.base64Url(response.signature),
		};
	}

	private static isPublicKey(credential: Credential | null): credential is PublicKeyCredential {
		return credential !== null && 'rawId' in credential && 'response' in credential;
	}

	private static isAssertion(
		response: AuthenticatorResponse,
	): response is AuthenticatorAssertionResponse {
		return 'authenticatorData' in response && 'signature' in response;
	}

	private static base64Url(buffer: ArrayBuffer): string {
		let binary = '';

		for (const byte of new Uint8Array(buffer)) {
			binary += String.fromCharCode(byte);
		}

		return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
	}

	private static fromBase64Url(text: string): Uint8Array<ArrayBuffer> {
		const base64 = text.replace(/-/g, '+').replace(/_/g, '/');
		const binary = atob(base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '='));

		return Uint8Array.from(binary, (char) => char.charCodeAt(0));
	}
}
