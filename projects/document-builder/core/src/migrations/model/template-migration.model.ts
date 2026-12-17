import { JsonObject } from '../../shared/types/json-object.type';

/**
 * Upgrades stored template JSON by one schema version, from `fromVersion` to
 * `fromVersion + 1`. Add one whenever the saved format changes, bump
 * `DOCUMENT_SCHEMA_VERSION`, and list it in `TEMPLATE_MIGRATIONS`.
 */
export abstract class TemplateMigration {
	abstract readonly fromVersion: number;

	/** Returns the upgraded JSON. `schemaVersion` is updated by the runner. */
	abstract migrate(data: JsonObject): JsonObject;
}
