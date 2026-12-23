import { Directive, input } from '@angular/core';
import {
	DocumentElement,
	ElementInput,
	ElementProps,
	IElementCommon,
	IValueContext,
} from 'document-builder/core';
import { ElementViewMode } from '../types/element-view-mode.type';

/**
 * Base class of every element view: the component that draws one element type inside
 * its box. The designer, the filler and the print HTML all use the same views.
 *
 * Elements are mutable, but `common` and `props` get a new identity on every change.
 * Read them in `computed()` (even when calling a method on `element()`), so the view
 * redraws when the element changes.
 */
@Directive()
export abstract class ElementViewDirective<
	P extends ElementProps = ElementProps,
	E extends DocumentElement<P> = DocumentElement<P>,
> {
	readonly element = input.required<E>();
	readonly common = input.required<IElementCommon>();
	readonly props = input.required<P>();
	/** Data and formatting for bound values. In the designer it holds the schema's examples. */
	readonly context = input.required<IValueContext>();
	readonly mode = input<ElementViewMode>('design');
	/** The filler's value for this element, if any. */
	readonly value = input<ElementInput | null>(null);
}
