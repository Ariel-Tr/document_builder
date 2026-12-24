import { Injectable, signal } from '@angular/core';
import { DocumentElement, SignatureElement } from 'document-builder/core';
import { IFillerAdjustTarget } from '../interfaces/filler-adjust-target.interface';

/**
 * What one filler shows above its pages: the signing pad, the input sheet, the move and
 * size panel, and notices.
 */
@Injectable()
export class FillerOverlayService {
	/** The signature open in the signing pad, or `null`. */
	readonly signing = signal<SignatureElement | null>(null);
	/** The element whose input is open in the bottom sheet on a phone, or `null`. */
	readonly sheet = signal<DocumentElement | null>(null);
	/** The movable element whose move and size panel is open, or `null`. */
	readonly adjusting = signal<IFillerAdjustTarget | null>(null);
	/** Translated messages about the last upload or date, such as a refused file. */
	readonly notices = signal<readonly string[]>([]);
}
