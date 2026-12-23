import { DocumentElement } from 'document-builder/core';

/** A movable element whose move and size panel is open. */
export interface IFillerAdjustTarget {
	readonly element: DocumentElement;
	/** The grip the panel opened from: it sits next to it and gives focus back to it. */
	readonly anchor: HTMLElement;
	/** The element's name, for the panel's heading. */
	readonly label: string;
}
