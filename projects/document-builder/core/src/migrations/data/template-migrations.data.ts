import { TemplateMigration } from '../model/template-migration.model';

/** Every migration, oldest first. Empty while the schema is at version 1. */
export const TEMPLATE_MIGRATIONS: readonly TemplateMigration[] = [];
