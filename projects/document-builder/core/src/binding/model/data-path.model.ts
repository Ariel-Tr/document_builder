import { JsonReader } from '../../shared/model/json-reader.model';
import { JsonValue } from '../../shared/types/json-value.type';
import { DATA_PATH_SEGMENT_PATTERN } from '../data/data-path-segment-pattern.data';
import { InvalidDataPathError } from './invalid-data-path-error.model';

/** A dot path into nested data, such as `client.address.city`. */
export class DataPath {
	private constructor(readonly segments: readonly string[]) {}

	/** Throws `InvalidDataPathError` for an empty or malformed path. */
	static parse(path: string): DataPath {
		const segments = path.split('.');

		if (!segments.every((segment) => DATA_PATH_SEGMENT_PATTERN.test(segment))) {
			throw new InvalidDataPathError(path);
		}

		return new DataPath(segments);
	}

	static isValid(path: string): boolean {
		return path.split('.').every((segment) => DATA_PATH_SEGMENT_PATTERN.test(segment));
	}

	/** The value at this path, or `undefined` when any step is missing. */
	read(data: JsonValue): JsonValue | undefined {
		let current: JsonValue | undefined = data;

		for (const segment of this.segments) {
			current = DataPath.step(current, segment);

			if (current === undefined) {
				return undefined;
			}
		}

		return current;
	}

	toString(): string {
		return this.segments.join('.');
	}

	private static step(value: JsonValue | undefined, segment: string): JsonValue | undefined {
		if (Array.isArray(value)) {
			const items: readonly JsonValue[] = value;

			return items[Number(segment)];
		}

		if (JsonReader.isObject(value) && Object.hasOwn(value, segment)) {
			return value[segment];
		}

		return undefined;
	}
}
