import { DataPath } from '../../binding/model/data-path.model';
import { DateValue } from '../../binding/model/date-value.model';
import { JsonObject } from '../../shared/types/json-object.type';
import { JsonValue } from '../../shared/types/json-value.type';
import { IFieldDefinition } from '../interfaces/field-definition.interface';
import { FieldType } from '../types/field-type.type';
import { DataSchemaError } from './data-schema-error.model';

/** The fields the host's data provides. The designer binds elements to these paths. */
export class DataSchema {
	/** ISO 4217 currency codes are three capital letters. */
	private static readonly CURRENCY_CODE = /^[A-Z]{3}$/;

	readonly fields: readonly IFieldDefinition[];

	/**
	 * Throws `DataSchemaError` for invalid, duplicate or overlapping paths, and for a
	 * currency that isn't a three-letter code.
	 */
	constructor(fields: readonly IFieldDefinition[]) {
		for (const field of fields) {
			if (!DataPath.isValid(field.path)) {
				throw new DataSchemaError(`"${field.path}" is not a valid data path.`);
			}

			if (field.currency !== undefined && !DataSchema.CURRENCY_CODE.test(field.currency)) {
				throw new DataSchemaError(
					`"${field.currency}" on "${field.path}" is not a currency code such as EUR.`,
				);
			}
		}

		for (const field of fields) {
			const clash = fields.find(
				(other) =>
					other !== field &&
					(other.path === field.path || other.path.startsWith(`${field.path}.`)),
			);

			if (clash) {
				throw new DataSchemaError(
					`"${field.path}" and "${clash.path}" can't both be fields.`,
				);
			}
		}

		this.fields = [...fields];
	}

	find(path: string): IFieldDefinition | undefined {
		return this.fields.find((field) => field.path === path);
	}

	has(path: string): boolean {
		return this.find(path) !== undefined;
	}

	ofTypes(types: readonly FieldType[]): readonly IFieldDefinition[] {
		return this.fields.filter((field) => types.includes(field.type));
	}

	/**
	 * Nested sample data built from each field's `example`, so the designer can preview
	 * without real data. Fields without an example get a value that fits their type.
	 */
	exampleData(today: Date = new Date()): JsonObject {
		const root: Record<string, JsonValue> = {};

		for (const field of this.fields) {
			DataSchema.write(
				root,
				DataPath.parse(field.path).segments,
				DataSchema.example(field, today),
			);
		}

		return root;
	}

	private static example(field: IFieldDefinition, today: Date): JsonValue {
		if (field.example !== undefined) {
			return field.example;
		}

		switch (field.type) {
			case 'number':
			case 'currency':
				return 1234.5;
			case 'date':
				return DateValue.toIsoDate(today);
			case 'boolean':
				return true;
			case 'imageUrl':
				return '';
			default:
				return field.label;
		}
	}

	private static write(
		root: Record<string, JsonValue>,
		segments: readonly string[],
		value: JsonValue,
	): void {
		let current = root;

		segments.slice(0, -1).forEach((segment) => {
			let existing: JsonValue | undefined;

			if (Object.hasOwn(current, segment)) {
				existing = current[segment];
			}

			if (typeof existing === 'object' && existing !== null && !Array.isArray(existing)) {
				current = existing as Record<string, JsonValue>;

				return;
			}

			const next: Record<string, JsonValue> = {};
			current[segment] = next;
			current = next;
		});

		current[segments[segments.length - 1] ?? ''] = value;
	}
}
