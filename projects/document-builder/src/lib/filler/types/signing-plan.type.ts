/**
 * How a signature is accepted on this device, decided when the signing pad opens:
 * `plain` (confirmation is off), `confirm` (the device confirms first), `unconfirmed`
 * (Preferred, but the device can't confirm) or `blocked` (Required, but it can't).
 */
export type SigningPlan =
	| { readonly kind: 'plain' }
	| { readonly kind: 'confirm' }
	| { readonly kind: 'unconfirmed' }
	| { readonly kind: 'blocked'; readonly messageKey: string };
