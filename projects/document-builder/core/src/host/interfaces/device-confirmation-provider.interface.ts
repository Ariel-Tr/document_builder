import { IDeviceConfirmationRecord } from './device-confirmation-record.interface';
import { IDeviceConfirmationRequest } from './device-confirmation-request.interface';

/**
 * Confirms a signer with the device's fingerprint, face or PIN unlock (WebAuthn).
 * Real proof needs the host's server to issue the challenge and verify the result;
 * a browser-only provider is a gate, not proof.
 */
export interface IDeviceConfirmationProvider {
	/** Whether this device can confirm at all. */
	isAvailable(): Promise<boolean>;

	/** Asks the signer to confirm. Rejects when the signer cancels or the check fails. */
	confirm(request: IDeviceConfirmationRequest): Promise<IDeviceConfirmationRecord>;
}
