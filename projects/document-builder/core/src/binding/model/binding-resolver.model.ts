import { JsonObject } from '../../shared/types/json-object.type';
import { JsonValue } from '../../shared/types/json-value.type';
import { BINDING_TOKEN_PATTERN } from '../data/binding-token-pattern.data';
import { DataPath } from './data-path.model';

/** Reads values from the host's data by path, and fills `{{path}}` tokens in text. */
export class BindingResolver {
	constructor(private readonly data: JsonObject) {}

	/** The paths used by `{{path}}` tokens in `text`, in order, without duplicates. */
	static tokens(text: string): readonly string[] {
		const paths = [...text.matchAll(BINDING_TOKEN_PATTERN)].map((match) => match[1] ?? '');

		return [...new Set(paths)].filter((path) => DataPath.isValid(path));
	}

	/** The value at `path`, or `undefined` when the path is invalid or has no value. */
	resolve(path: string): JsonValue | undefined {
		if (!DataPath.isValid(path)) {
			return undefined;
		}

		return DataPath.parse(path).read(this.data);
	}

	/** `text` with every `{{path}}` token replaced. Missing values, objects and lists become empty. */
	resolveText(text: string): string {
		return text.replace(BINDING_TOKEN_PATTERN, (_token: string, path: string) =>
			BindingResolver.toText(this.resolve(path)),
		);
	}

	/** Text for a primitive value; empty for missing values, objects and lists. */
	static toText(value: JsonValue | undefined): string {
		if (typeof value === 'string') {
			return value;
		}

		if (typeof value === 'number' || typeof value === 'boolean') {
			return String(value);
		}

		return '';
	}
}
