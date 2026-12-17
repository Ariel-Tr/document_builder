import { HEX_COLOR_PATTERN } from '../../shared/data/hex-color-pattern.data';
import { IPropertyDescriptor } from '../interfaces/property-descriptor.interface';
import { ElementProps } from '../types/element-props.type';
import { PropertyValue } from '../types/property-value.type';

/**
 * The type-specific properties of an element type. It supplies defaults and turns
 * untrusted values (stored JSON, panel input) into valid props: missing or invalid
 * values fall back to the default, numbers are clamped to their limits.
 */
export class PropertySchema<P extends ElementProps> {
	private readonly byKey: ReadonlyMap<string, IPropertyDescriptor>;

	constructor(readonly descriptors: readonly IPropertyDescriptor[]) {
		const byKey = new Map<string, IPropertyDescriptor>();

		for (const descriptor of descriptors) {
			if (byKey.has(descriptor.key)) {
				throw new Error(`Property "${descriptor.key}" is described twice.`);
			}

			byKey.set(descriptor.key, descriptor);
		}

		this.byKey = byKey;
	}

	descriptor(key: string): IPropertyDescriptor | undefined {
		return this.byKey.get(key);
	}

	defaults(): P {
		return this.sanitise({});
	}

	sanitise(raw: Readonly<Record<string, unknown>>): P {
		const entries = this.descriptors.map((descriptor) => [
			descriptor.key,
			this.sanitiseValue(descriptor, raw[descriptor.key]),
		]);

		return Object.fromEntries(entries) as P;
	}

	/** `current` with `patch` applied. Unknown keys and `undefined` values in `patch` are ignored. */
	merge(current: P, patch: Readonly<Record<string, unknown>>): P {
		const defined = Object.entries(patch).filter(([, value]) => value !== undefined);

		return this.sanitise({ ...current, ...Object.fromEntries(defined) });
	}

	private sanitiseValue(descriptor: IPropertyDescriptor, value: unknown): PropertyValue {
		if (value === null && descriptor.nullable) {
			return null;
		}

		switch (descriptor.editor) {
			case 'number':
				return this.sanitiseNumber(descriptor, value);
			case 'toggle':
				return this.sanitiseBoolean(descriptor, value);
			case 'color':
				return this.sanitiseColor(descriptor, value);
			case 'select':
				return this.sanitiseOption(descriptor, value);
			case 'pages':
				return this.sanitiseIdList(descriptor, value);
			default:
				return this.sanitiseString(descriptor, value);
		}
	}

	private sanitiseNumber(descriptor: IPropertyDescriptor, value: unknown): PropertyValue {
		if (typeof value !== 'number' || !Number.isFinite(value)) {
			return descriptor.defaultValue;
		}

		const min = descriptor.min ?? Number.NEGATIVE_INFINITY;
		const max = descriptor.max ?? Number.POSITIVE_INFINITY;

		return Math.min(max, Math.max(min, value));
	}

	private sanitiseBoolean(descriptor: IPropertyDescriptor, value: unknown): PropertyValue {
		if (typeof value === 'boolean') {
			return value;
		}

		return descriptor.defaultValue;
	}

	private sanitiseColor(descriptor: IPropertyDescriptor, value: unknown): PropertyValue {
		if (typeof value === 'string' && HEX_COLOR_PATTERN.test(value)) {
			return value.toLowerCase();
		}

		return descriptor.defaultValue;
	}

	private sanitiseOption(descriptor: IPropertyDescriptor, value: unknown): PropertyValue {
		if (typeof value === 'string' && (descriptor.options ?? []).includes(value)) {
			return value;
		}

		return descriptor.defaultValue;
	}

	private sanitiseIdList(descriptor: IPropertyDescriptor, value: unknown): PropertyValue {
		if (!Array.isArray(value)) {
			return descriptor.defaultValue;
		}

		const items: readonly unknown[] = value;

		return items.filter((item): item is string => typeof item === 'string');
	}

	private sanitiseString(descriptor: IPropertyDescriptor, value: unknown): PropertyValue {
		if (typeof value === 'string') {
			return value;
		}

		return descriptor.defaultValue;
	}
}
