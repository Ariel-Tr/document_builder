import { DOCUMENT } from '@angular/common';
import { inject, InjectionToken } from '@angular/core';
import { ISignatureTarget } from '../interfaces/signature-target.interface';

/** Makes the canvas a signature image is drawn on; tests replace it, as jsdom can't draw. */
export const SIGNATURE_TARGET_FACTORY = new InjectionToken<() => ISignatureTarget>(
	'SIGNATURE_TARGET_FACTORY',
	{
		providedIn: 'root',
		factory: () => {
			const document = inject(DOCUMENT);

			return () => document.createElement('canvas');
		},
	},
);
