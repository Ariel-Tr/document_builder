import { Injectable, signal } from '@angular/core';
import { DocumentElement, SignatureElement } from 'document-builder/core';

/** What one filler shows above its pages: the signing pad, the input sheet and notices. */
@Injectable()
export class FillerOverlayService {
	/** The signature open in the signing pad, or `null`. */
	readonly signing = signal<SignatureElement | null>(null);
	/** The element whose input is open in the bottom sheet on a phone, or `null`. */
	readonly sheet = signal<DocumentElement | null>(null);
	/** Translated messages about the last upload, such as a refused file. */
	readonly notices = signal<readonly string[]>([]);
}
