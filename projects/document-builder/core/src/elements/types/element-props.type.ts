import { PropertyValue } from './property-value.type';

/** The type-specific properties of an element, keyed by property name. */
export type ElementProps = { readonly [key: string]: PropertyValue };
