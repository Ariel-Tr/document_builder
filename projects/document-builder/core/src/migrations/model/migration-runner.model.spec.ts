import { JsonObject } from '../../shared/types/json-object.type';
import { TEMPLATE_MIGRATIONS } from '../data/template-migrations.data';
import { MigrationRunner } from './migration-runner.model';
import { TemplateMigration } from './template-migration.model';
import { TemplateMigrationError } from './template-migration-error.model';

class RenameTitleMigration extends TemplateMigration {
	readonly fromVersion = 1;

	migrate(data: JsonObject): JsonObject {
		const { title, ...rest } = data;

		return { ...rest, name: title ?? '' };
	}
}

class AddPageLimitMigration extends TemplateMigration {
	readonly fromVersion = 2;

	migrate(data: JsonObject): JsonObject {
		return { ...data, pageLimit: null };
	}
}

describe('MigrationRunner', () => {
	it('leaves current templates alone', () => {
		const runner = new MigrationRunner(TEMPLATE_MIGRATIONS);
		const data = { schemaVersion: 1, name: 'x' };

		expect(runner.run(data)).toBe(data);
	});

	it('upgrades one version at a time and records the new version', () => {
		const runner = new MigrationRunner(
			[new AddPageLimitMigration(), new RenameTitleMigration()],
			3,
		);

		expect(runner.run({ schemaVersion: 1, title: 'Old' })).toEqual({
			schemaVersion: 3,
			name: 'Old',
			pageLimit: null,
		});
		expect(runner.run({ schemaVersion: 2, name: 'Mid' })).toEqual({
			schemaVersion: 3,
			name: 'Mid',
			pageLimit: null,
		});
	});

	it('fails clearly when it cannot upgrade', () => {
		const runner = new MigrationRunner([new RenameTitleMigration()], 3);

		expect(() => runner.run({ schemaVersion: 1 })).toThrow(
			'No migration upgrades schema version 2',
		);
		expect(() => runner.run({ schemaVersion: 4 })).toThrow('only reads up to 3');
		expect(() => runner.run({ schemaVersion: '1' })).toThrow(TemplateMigrationError);
		expect(() => runner.run({})).toThrow(TemplateMigrationError);
		expect(() => runner.run('text')).toThrow(TemplateMigrationError);
	});

	it('refuses two migrations from the same version', () => {
		expect(
			() => new MigrationRunner([new RenameTitleMigration(), new RenameTitleMigration()]),
		).toThrow(TemplateMigrationError);
	});
});
