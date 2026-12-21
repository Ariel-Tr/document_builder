import { ElementInput, IElementInit, JsonObject } from 'document-builder/core';
import { ElementViewMode } from '../../elements/types/element-view-mode.type';

/** How `ElementViewHarness.render()` draws an element. */
export interface IElementViewOptions {
	readonly init?: IElementInit;
	readonly mode?: ElementViewMode;
	/** The filler's value for the element. */
	readonly value?: ElementInput | null;
	/** The data bound elements read. */
	readonly data?: JsonObject;
}
