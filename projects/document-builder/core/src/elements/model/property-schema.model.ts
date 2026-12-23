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

		for (const descriptor of descriptors) {
			const condition = descriptor.visibleWhen;

			if (condition && !byKey.has(condition.key)) {
				throw new Error(
					`Property "${descriptor.key}" depends on "${condition.key}", which isn't described.`,
				);
			}
		}

		this.byKey = byKey;
	}

	/** Whether the panel shows `descriptor` for an element whose props are `props`. */
	static isVisible(
		descriptor: IPropertyDescriptor,
		props: Readonly<Record<string, unknown>>,
	): boolean {
		const condition = descriptor.visibleWhen;

		if (!condition) {
			return true;
		}

		const value = props[condition.key];

		return condition.values.some((allowed) => allowed === value);
	}

	descriptor(key: string): IPropertyDescriptor | undefined {
		return this.byKey.get(key);
	}

	/** The descriptors the panel shows for `props`, in order. */
	visible(props: P): readonly IPropertyDescriptor[] {
		return this.descriptors.filter((descriptor) => PropertySchema.isVisible(descriptor, props));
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

	/**
	 * `patch` plus the `shownValue` of each property the patch shows while that property
	 * still holds its default. Properties the patch sets itself are left as they are.
	 */
	withShownValues(
		current: P,
		patch: Readonly<Record<string, PropertyValue | undefined>>,
	): Record<string, PropertyValue | undefined> {
		const next = this.merge(current, patch);
		const completed: Record<string, PropertyValue | undefined> = { ...patch };

		for (const descriptor of this.descriptors) {
			const { key, shownValue } = descriptor;
			const appears =
				!PropertySchema.isVisible(descriptor, current) &&
				PropertySchema.isVisible(descriptor, next);

			if (
				shownValue !== undefined &&
				appears &&
				!Object.hasOwn(patch, key) &&
				current[key] === descriptor.defaultValue
			) {
				completed[key] = shownValue;
			}
		}

		return completed;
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
