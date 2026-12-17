import { DOCUMENT_SCHEMA_VERSION } from '../../data/document-schema-version.data';
import { JsonReader } from '../../shared/model/json-reader.model';
import { JsonObject } from '../../shared/types/json-object.type';
import { TemplateMigration } from './template-migration.model';
import { TemplateMigrationError } from './template-migration-error.model';

/** Brings stored template JSON up to the current schema version, one migration at a time. */
export class MigrationRunner {
	private readonly byVersion = new Map<number, TemplateMigration>();

	constructor(
		migrations: readonly TemplateMigration[],
		private readonly currentVersion = DOCUMENT_SCHEMA_VERSION,
	) {
		for (const migration of migrations) {
			if (this.byVersion.has(migration.fromVersion)) {
				throw new TemplateMigrationError(
					`Two migrations upgrade from schema version ${migration.fromVersion}.`,
				);
			}

			this.byVersion.set(migration.fromVersion, migration);
		}
	}

	run(raw: unknown): JsonObject {
		if (!JsonReader.isObject(raw)) {
			throw new TemplateMigrationError('A stored template must be a JSON object.');
		}

		let version = MigrationRunner.versionOf(raw);
		let data: JsonObject = raw;

		if (version > this.currentVersion) {
			throw new TemplateMigrationError(
				`This template uses schema version ${version}, but this version of the plugin only reads up to ${this.currentVersion}.`,
			);
		}

		while (version < this.currentVersion) {
			const migration = this.byVersion.get(version);

			if (!migration) {
				throw new TemplateMigrationError(
					`No migration upgrades schema version ${version}.`,
				);
			}

			version += 1;
			data = { ...migration.migrate(data), schemaVersion: version };
		}

		return data;
	}

	private static versionOf(data: JsonObject): number {
		const version = data['schemaVersion'];

		if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) {
			throw new TemplateMigrationError(
				'A stored template needs a whole-number schemaVersion.',
			);
		}

		return version;
	}
}
