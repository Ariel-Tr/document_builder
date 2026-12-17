import { JsonObject } from '../../shared/types/json-object.type';
import { DeviceConfirmationStatus } from '../types/device-confirmation-status.type';

/** The result of asking the signer's device to confirm a signature. */
export interface IDeviceConfirmationRecord {
	readonly elementId: string;
	readonly status: DeviceConfirmationStatus;
	/** ISO timestamp. */
	readonly at: string;
	/** Provider-specific proof, such as a WebAuthn assertion, for the host's server to verify. */
	readonly proof: JsonObject | null;
}
