import { DOCUMENT_SCHEMA_VERSION } from './document-schema-version.data';

describe('DOCUMENT_SCHEMA_VERSION', () => {
  it('is a positive whole number', () => {
    expect(Number.isInteger(DOCUMENT_SCHEMA_VERSION)).toBe(true);
    expect(DOCUMENT_SCHEMA_VERSION).toBeGreaterThan(0);
  });
});
