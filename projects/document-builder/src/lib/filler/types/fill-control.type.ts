import { ElementInputKind } from 'document-builder/core';

/**
 * What a fillable element offers on the page: its input (`text`, `date`), a button that
 * opens the file chooser (`image`) or the signing pad (`signature`), a button that opens
 * the bottom sheet on a phone (`sheet`), or a note when the host can't store files
 * (`unavailable`).
 */
export type FillControl = ElementInputKind | 'sheet' | 'unavailable';
