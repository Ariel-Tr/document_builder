import { JsonObject } from '../types/json-object.type';
import { JsonValue } from '../types/json-value.type';
import { JsonFormatError } from './json-format-error.model';

/**
 * Reads typed values out of untrusted JSON (stored templates and documents) and
 * throws a `JsonFormatError` naming the exact path when a value has the wrong shape.
 */
export class JsonReader {
	constructor(
		private readonly value: JsonObject,
		private readonly path = '$',
	) {}

	static isObject(value: unknown): value is JsonObject {
		return typeof value === 'object' && value !== null && !Array.isArray(value);
	}

	static from(value: unknown, path = '$'): JsonReader {
		if (!JsonReader.isObject(value)) {
			throw new JsonFormatError(path, 'an object');
		}

		return new JsonReader(value, path);
	}

	get raw(): JsonObject {
		return this.value;
	}

	has(key: string): boolean {
		return this.value[key] !== undefined;
	}

	string(key: string): string {
		const value = this.value[key];

		if (typeof value !== 'string') {
			throw new JsonFormatError(this.at(key), 'a string');
		}

		return value;
	}

	nullableString(key: string): string | null {
		const value = this.value[key];

		if (value === null || value === undefined) {
			return null;
		}

		return this.string(key);
	}

	number(key: string): number {
		const value = this.value[key];

		if (typeof value !== 'number' || !Number.isFinite(value)) {
			throw new JsonFormatError(this.at(key), 'a number');
		}

		return value;
	}

	nullableNumber(key: string): number | null {
		const value = this.value[key];

		if (value === null || value === undefined) {
			return null;
		}

		return this.number(key);
	}

	/** A string that must be one of `options`. */
	option<T extends string>(key: string, options: readonly T[]): T {
		const value = this.string(key);
		const option = options.find((item) => item === value);

		if (option === undefined) {
			throw new JsonFormatError(this.at(key), `one of ${options.join(', ')}`);
		}

		return option;
	}

	boolean(key: string): boolean {
		const value = this.value[key];

		if (typeof value !== 'boolean') {
			throw new JsonFormatError(this.at(key), 'true or false');
		}

		return value;
	}

	object(key: string): JsonReader {
		return JsonReader.from(this.value[key], this.at(key));
	}

	nullableObject(key: string): JsonReader | null {
		const value = this.value[key];

		if (value === null || value === undefined) {
			return null;
		}

		return this.object(key);
	}

	/** Each item of an array of objects. A missing key reads as an empty array. */
	objects(key: string): readonly JsonReader[] {
		const value = this.value[key];

		if (value === undefined) {
			return [];
		}

		if (!Array.isArray(value)) {
			throw new JsonFormatError(this.at(key), 'an array');
		}

		const items: readonly JsonValue[] = value;

		return items.map((item, index) => JsonReader.from(item, `${this.at(key)}[${index}]`));
	}

	/** Each entry of an object whose values are objects. A missing key reads as no entries. */
	entries(key: string): readonly (readonly [string, JsonReader])[] {
		if (this.value[key] === undefined) {
			return [];
		}

		const object = this.object(key);

		return Object.keys(object.raw).map(
			(entryKey) => [entryKey, object.object(entryKey)] as const,
		);
	}

	private at(key: string): string {
		return `${this.path}.${key}`;
	}
}
