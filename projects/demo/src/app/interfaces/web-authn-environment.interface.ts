import { CredentialAccess } from '../types/credential-access.type';

/** The browser features the demo's device confirmation uses, so tests can stand in for them. */
export interface IWebAuthnEnvironment {
	/** `navigator.credentials`, or `null` where the browser has no WebAuthn. */
	readonly credentials: CredentialAccess | null;
	/** Whether the device has a fingerprint, face or PIN unlock WebAuthn can use. */
	platformAvailable(): Promise<boolean>;
	/** Where the registered credential's ID is kept between visits. */
	readonly storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
	/** Random bytes, for challenges and the user handle. */
	random(length: number): Uint8Array<ArrayBuffer>;
}
