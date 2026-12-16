export interface IDeviceConfirmationRequest {
	readonly documentId: string;
	readonly elementId: string;
	/** Signer role from the signature element, such as "Client". May be empty. */
	readonly role: string;
}
