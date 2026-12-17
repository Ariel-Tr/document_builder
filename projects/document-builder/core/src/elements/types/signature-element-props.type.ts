export type SignatureElementProps = {
	/** Who signs, for example "Client" or "Witness". */
	readonly role: string;
	/** Print the signing date under the signature. */
	readonly stampDate: boolean;
	/** Pen thickness in points. */
	readonly inkWidth: number;
	/** Device confirmation (fingerprint, face or PIN) before the signature is accepted. */
	readonly confirmation: 'off' | 'preferred' | 'required';
};
