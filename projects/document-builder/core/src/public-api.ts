/*
 * Public API of `document-builder/core`.
 * Framework-free: nothing in this entry point may import from `@angular/*`.
 */

// Schema version
export * from './data/document-schema-version.data';

// Shared
export * from './shared/data/hex-color-pattern.data';
export * from './shared/interfaces/box.interface';
export * from './shared/interfaces/id-generator.interface';
export * from './shared/model/box.model';
export * from './shared/model/json-format-error.model';
export * from './shared/model/json-reader.model';
export * from './shared/model/random-id-generator.model';
export * from './shared/model/sequential-id-generator.model';
export * from './shared/types/json-object.type';
export * from './shared/types/json-value.type';

// Binding
export * from './binding/model/binding-resolver.model';
export * from './binding/model/data-path.model';
export * from './binding/model/date-pattern.model';
export * from './binding/model/date-value.model';
export * from './binding/model/invalid-data-path-error.model';
export * from './binding/model/value-formatter.model';

// Data schema
export * from './schema/interfaces/field-definition.interface';
export * from './schema/model/data-schema-error.model';
export * from './schema/model/data-schema.model';
export * from './schema/types/field-type.type';

// Elements
export * from './elements/data/barcode-element-definition.data';
export * from './elements/data/bound-field-element-definition.data';
export * from './elements/data/built-in-element-definitions.data';
export * from './elements/data/common-property-descriptors.data';
export * from './elements/data/date-element-definition.data';
export * from './elements/data/default-element-common.data';
export * from './elements/data/ellipse-element-definition.data';
export * from './elements/data/fill-color-descriptor.data';
export * from './elements/data/image-element-definition.data';
export * from './elements/data/line-element-definition.data';
export * from './elements/data/rectangle-element-definition.data';
export * from './elements/data/shape-stroke-descriptors.data';
export * from './elements/data/signature-element-definition.data';
export * from './elements/data/text-element-definition.data';
export * from './elements/data/text-style-descriptors.data';
export * from './elements/data/watermark-element-definition.data';
export * from './elements/interfaces/display-value.interface';
export * from './elements/interfaces/element-common.interface';
export * from './elements/interfaces/element-data.interface';
export * from './elements/interfaces/element-definition-options.interface';
export * from './elements/interfaces/element-definition.interface';
export * from './elements/interfaces/element-init.interface';
export * from './elements/interfaces/element-state.interface';
export * from './elements/interfaces/property-descriptor.interface';
export * from './elements/interfaces/property-condition.interface';
export * from './elements/interfaces/value-context.interface';
export * from './elements/model/barcode-element.model';
export * from './elements/model/bound-field-element.model';
export * from './elements/model/date-element.model';
export * from './elements/model/document-element.model';
export * from './elements/model/duplicate-element-type-error.model';
export * from './elements/model/element-definition.model';
export * from './elements/model/element-registry.model';
export * from './elements/model/ellipse-element.model';
export * from './elements/model/image-element.model';
export * from './elements/model/line-element.model';
export * from './elements/model/property-schema.model';
export * from './elements/model/rectangle-element.model';
export * from './elements/model/shape-element.model';
export * from './elements/model/signature-element.model';
export * from './elements/model/tab-order.model';
export * from './elements/model/text-element.model';
export * from './elements/model/textual-element.model';
export * from './elements/model/unknown-element-type-error.model';
export * from './elements/model/watermark-element.model';
export * from './elements/types/barcode-element-props.type';
export * from './elements/types/bound-field-element-props.type';
export * from './elements/types/date-element-props.type';
export * from './elements/types/element-common-input.type';
export * from './elements/types/element-input-kind.type';
export * from './elements/types/element-input.type';
export * from './elements/types/element-placement.type';
export * from './elements/types/element-props.type';
export * from './elements/types/element-source.type';
export * from './elements/types/ellipse-element-props.type';
export * from './elements/types/image-element-props.type';
export * from './elements/types/image-source.type';
export * from './elements/types/line-element-props.type';
export * from './elements/types/property-editor.type';
export * from './elements/types/property-group.type';
export * from './elements/types/property-value.type';
export * from './elements/types/rectangle-element-props.type';
export * from './elements/types/shape-stroke-props.type';
export * from './elements/types/signature-element-props.type';
export * from './elements/types/text-element-props.type';
export * from './elements/types/text-style-props.type';
export * from './elements/types/watermark-element-props.type';

// Templates
export * from './template/data/page-formats.data';
export * from './template/data/page-orientations.data';
export * from './template/data/page-sizes.data';
export * from './template/interfaces/element-location.interface';
export * from './template/interfaces/page-data.interface';
export * from './template/interfaces/page-dimensions.interface';
export * from './template/interfaces/page-init.interface';
export * from './template/interfaces/removed-element.interface';
export * from './template/interfaces/removed-page.interface';
export * from './template/interfaces/removed-watermark.interface';
export * from './template/interfaces/template-data.interface';
export * from './template/interfaces/template-init.interface';
export * from './template/interfaces/template-summary.interface';
export * from './template/interfaces/template-version-info.interface';
export * from './template/model/document-page.model';
export * from './template/model/document-template.model';
export * from './template/model/duplicate-id-error.model';
export * from './template/model/last-page-error.model';
export * from './template/model/page-limit-exceeded-error.model';
export * from './template/model/template-repository.model';
export * from './template/model/template-serializer.model';
export * from './template/types/page-format.type';
export * from './template/types/page-orientation.type';

// Migrations
export * from './migrations/data/template-migrations.data';
export * from './migrations/model/migration-runner.model';
export * from './migrations/model/template-migration-error.model';
export * from './migrations/model/template-migration.model';

// Commands and undo history
export * from './commands/interfaces/element-patch.interface';
export * from './commands/interfaces/page-patch.interface';
export * from './commands/interfaces/template-settings-patch.interface';
export * from './commands/model/add-element-command.model';
export * from './commands/model/add-page-command.model';
export * from './commands/model/add-watermark-command.model';
export * from './commands/model/command-history.model';
export * from './commands/model/command.model';
export * from './commands/model/composite-command.model';
export * from './commands/model/move-page-command.model';
export * from './commands/model/remove-element-command.model';
export * from './commands/model/remove-page-command.model';
export * from './commands/model/remove-watermark-command.model';
export * from './commands/model/reorder-element-command.model';
export * from './commands/model/update-element-command.model';
export * from './commands/model/update-page-command.model';
export * from './commands/model/update-template-command.model';
export * from './commands/types/history-listener.type';

// Barcodes
export * from './barcodes/interfaces/barcode-encode-options.interface';
export * from './barcodes/interfaces/barcode-svg-options.interface';
export * from './barcodes/interfaces/barcode-drawing.interface';
export * from './barcodes/model/barcode-encoder-registry.model';
export * from './barcodes/model/barcode-encoder.model';
export * from './barcodes/model/barcode-encoding-error.model';
export * from './barcodes/model/barcode-matrix.model';
export * from './barcodes/model/barcode-svg-renderer.model';
export * from './barcodes/model/code128-encoder.model';
export * from './barcodes/model/qr-encoder.model';
export * from './barcodes/model/qr-symbol.model';
export * from './barcodes/model/unknown-barcode-format-error.model';
export * from './barcodes/types/barcode-dimension.type';
export * from './barcodes/types/qr-error-correction-level.type';

// Filled documents
export * from './document/data/document-statuses.data';
export * from './document/interfaces/document-problem.interface';
export * from './document/interfaces/document-summary.interface';
export * from './document/interfaces/filled-document-data.interface';
export * from './document/interfaces/filled-document-init.interface';
export * from './document/model/completed-document-error.model';
export * from './document/model/document-repository.model';
export * from './document/model/document-input-error.model';
export * from './document/model/filled-document.model';
export * from './document/model/incomplete-document-error.model';
export * from './document/types/document-problem-reason.type';
export * from './document/types/document-status.type';

// Export
export * from './export/interfaces/print-document-init.interface';
export * from './export/model/data-url.model';
export * from './export/model/html-text.model';
export * from './export/model/print-document.model';
export * from './export/model/print-page-layout.model';

// Host interfaces
export * from './host/data/device-confirmation-statuses.data';
export * from './host/interfaces/asset-ref.interface';
export * from './host/interfaces/asset-store.interface';
export * from './host/interfaces/device-confirmation-provider.interface';
export * from './host/interfaces/device-confirmation-record.interface';
export * from './host/interfaces/device-confirmation-request.interface';
export * from './host/interfaces/document-store.interface';
export * from './host/interfaces/page-rasterizer.interface';
export * from './host/interfaces/pdf-renderer.interface';
export * from './host/interfaces/print-snapshot.interface';
export * from './host/interfaces/rasterize-options.interface';
export * from './host/interfaces/rasterized-page.interface';
export * from './host/interfaces/template-store.interface';
export * from './host/model/document-not-found-error.model';
export * from './host/model/memory-document-store.model';
export * from './host/model/memory-template-store.model';
export * from './host/model/template-not-found-error.model';
export * from './host/types/device-confirmation-status.type';
