import { DateValue } from '../../binding/model/date-value.model';
import { IValueContext } from '../../elements/interfaces/value-context.interface';
import { DocumentElement } from '../../elements/model/document-element.model';
import { ElementInput } from '../../elements/types/element-input.type';
import { DOCUMENT_SCHEMA_VERSION } from '../../data/document-schema-version.data';
import { DEVICE_CONFIRMATION_STATUSES } from '../../host/data/device-confirmation-statuses.data';
import { IDeviceConfirmationRecord } from '../../host/interfaces/device-confirmation-record.interface';
import { IBox } from '../../shared/interfaces/box.interface';
import { IIdGenerator } from '../../shared/interfaces/id-generator.interface';
import { Box } from '../../shared/model/box.model';
import { JsonFormatError } from '../../shared/model/json-format-error.model';
import { JsonReader } from '../../shared/model/json-reader.model';
import { JsonObject } from '../../shared/types/json-object.type';
import { DocumentTemplate } from '../../template/model/document-template.model';
import { DOCUMENT_STATUSES } from '../data/document-statuses.data';
import { IDocumentProblem } from '../interfaces/document-problem.interface';
import { IFilledDocumentData } from '../interfaces/filled-document-data.interface';
import { IFilledDocumentInit } from '../interfaces/filled-document-init.interface';
import { DocumentStatus } from '../types/document-status.type';
import { CompletedDocumentError } from './completed-document-error.model';
import { DocumentInputError } from './document-input-error.model';
import { IncompleteDocumentError } from './incomplete-document-error.model';

/**
 * One filling of a template: pinned to the template version, with the data used,
 * the filler's values, moved elements and device confirmations. A draft until
 * `complete()`, then it never changes.
 */
export class FilledDocument {
	private static readonly ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

	readonly id: string;
	readonly templateId: string;
	readonly templateVersion: number;
	readonly data: JsonObject;
	readonly createdAt: string;

	private statusState: DocumentStatus;
	private completedAtState: string | null;
	private readonly inputMap = new Map<string, ElementInput>();
	private readonly boxMap = new Map<string, IBox>();
	private readonly confirmationMap = new Map<string, IDeviceConfirmationRecord>();

	constructor(init: IFilledDocumentInit) {
		this.id = init.id;
		this.templateId = init.templateId;
		this.templateVersion = init.templateVersion;
		this.data = structuredClone(init.data);
		this.createdAt = init.createdAt;
		this.statusState = init.status ?? 'draft';
		this.completedAtState = init.completedAt ?? null;

		for (const [elementId, input] of Object.entries(init.inputs ?? {})) {
			FilledDocument.assertValidInput(input);
			this.inputMap.set(elementId, input);
		}

		for (const [elementId, box] of Object.entries(init.boxes ?? {})) {
			this.boxMap.set(elementId, Box.from(box).clampWithin().toJSON());
		}

		for (const record of init.confirmations ?? []) {
			this.confirmationMap.set(record.elementId, record);
		}
	}

	/** A new draft for a saved template. */
	static start(
		template: DocumentTemplate,
		data: JsonObject,
		ids: IIdGenerator,
		now: Date = new Date(),
	): FilledDocument {
		if (template.version < 1) {
			throw new DocumentInputError('Save the template before filling it in.');
		}

		return new FilledDocument({
			id: ids.next(),
			templateId: template.id,
			templateVersion: template.version,
			data,
			createdAt: now.toISOString(),
		});
	}

	/** Reads a stored document and checks every value. */
	static fromData(raw: unknown): FilledDocument {
		const reader = JsonReader.from(raw);
		const schemaVersion = reader.number('schemaVersion');

		if (
			!Number.isInteger(schemaVersion) ||
			schemaVersion < 1 ||
			schemaVersion > DOCUMENT_SCHEMA_VERSION
		) {
			throw new JsonFormatError(
				'$.schemaVersion',
				`a version from 1 to ${DOCUMENT_SCHEMA_VERSION}`,
			);
		}

		return new FilledDocument({
			id: reader.string('id'),
			templateId: reader.string('templateId'),
			templateVersion: reader.number('templateVersion'),
			status: reader.option('status', DOCUMENT_STATUSES),
			data: reader.object('data').raw,
			createdAt: reader.string('createdAt'),
			completedAt: reader.nullableString('completedAt'),
			inputs: Object.fromEntries(
				reader.entries('inputs').map(([id, item]) => [id, FilledDocument.readInput(item)]),
			),
			boxes: Object.fromEntries(
				reader.entries('boxes').map(([id, item]) => [id, FilledDocument.readBox(item)]),
			),
			confirmations: reader
				.objects('confirmations')
				.map((item) => FilledDocument.readRecord(item)),
		});
	}

	get status(): DocumentStatus {
		return this.statusState;
	}

	get isCompleted(): boolean {
		return this.statusState === 'completed';
	}

	get completedAt(): string | null {
		return this.completedAtState;
	}

	get confirmations(): readonly IDeviceConfirmationRecord[] {
		return [...this.confirmationMap.values()];
	}

	input(elementId: string): ElementInput | null {
		return this.inputMap.get(elementId) ?? null;
	}

	confirmation(elementId: string): IDeviceConfirmationRecord | null {
		return this.confirmationMap.get(elementId) ?? null;
	}

	/** Where `element` is now: moved by the filler, or where the designer put it. */
	boxFor(element: DocumentElement): Box {
		const moved = this.boxMap.get(element.id);

		if (moved) {
			return Box.from(moved);
		}

		return element.box;
	}

	/**
	 * Sets the filler's value for `element`. A new signature drops the element's old
	 * device confirmation, since that confirmed a different signature.
	 */
	setInput(element: DocumentElement, input: ElementInput): void {
		this.assertDraft();

		const kind = element.inputKind();

		if (kind === null) {
			throw new DocumentInputError(`Element "${element.id}" can't be filled in.`);
		}

		if (input.kind !== kind) {
			throw new DocumentInputError(
				`Element "${element.id}" takes a ${kind}, not a ${input.kind}.`,
			);
		}

		FilledDocument.assertValidInput(input);
		this.inputMap.set(element.id, input);
		this.confirmationMap.delete(element.id);
	}

	clearInput(elementId: string): void {
		this.assertDraft();
		this.inputMap.delete(elementId);
		this.confirmationMap.delete(elementId);
	}

	/** Moves a filler-movable element, kept inside its movable area. Returns where it ended up. */
	moveElement(element: DocumentElement, box: IBox): Box {
		this.assertDraft();

		if (!element.common.fillerMovable) {
			throw new DocumentInputError(`Element "${element.id}" can't be moved by the filler.`);
		}

		const area = Box.from(element.common.movableArea ?? Box.PAGE);
		const placed = Box.from(box).clampWithin(area);

		this.boxMap.set(element.id, placed.toJSON());

		return placed;
	}

	recordConfirmation(record: IDeviceConfirmationRecord): void {
		this.assertDraft();

		if (!this.inputMap.has(record.elementId)) {
			throw new DocumentInputError(
				`Element "${record.elementId}" has no signature to confirm.`,
			);
		}

		this.confirmationMap.set(record.elementId, record);
	}

	/** What still stops `complete()`, in page order. */
	problems(template: DocumentTemplate, context: IValueContext): readonly IDocumentProblem[] {
		const problems: IDocumentProblem[] = [];

		for (const element of template.elements()) {
			if (!element.isFillable()) {
				continue;
			}

			const input = this.input(element.id);

			if (element.common.required && !element.hasValue(input, context)) {
				problems.push({ elementId: element.id, reason: 'missing' });
			}

			if (
				input !== null &&
				element.needsDeviceConfirmation() &&
				!this.isConfirmed(element.id)
			) {
				problems.push({ elementId: element.id, reason: 'unconfirmed' });
			}
		}

		return problems;
	}

	/** Locks the document. Throws `IncompleteDocumentError` while `problems()` isn't empty. */
	complete(template: DocumentTemplate, context: IValueContext, now: Date = new Date()): void {
		this.assertDraft();

		if (template.id !== this.templateId || template.version !== this.templateVersion) {
			throw new DocumentInputError(
				'This document was filled from a different template version.',
			);
		}

		const problems = this.problems(template, context);

		if (problems.length > 0) {
			throw new IncompleteDocumentError(problems);
		}

		this.statusState = 'completed';
		this.completedAtState = now.toISOString();
	}

	toData(): IFilledDocumentData {
		return {
			schemaVersion: DOCUMENT_SCHEMA_VERSION,
			id: this.id,
			templateId: this.templateId,
			templateVersion: this.templateVersion,
			status: this.statusState,
			data: structuredClone(this.data),
			inputs: Object.fromEntries(this.inputMap),
			boxes: Object.fromEntries(this.boxMap),
			confirmations: this.confirmations,
			createdAt: this.createdAt,
			completedAt: this.completedAtState,
		};
	}

	private isConfirmed(elementId: string): boolean {
		return this.confirmationMap.get(elementId)?.status === 'confirmed';
	}

	private assertDraft(): void {
		if (this.isCompleted) {
			throw new CompletedDocumentError(this.id);
		}
	}

	private static assertValidInput(input: ElementInput): void {
		switch (input.kind) {
			case 'text':
				return;
			case 'date':
				if (
					!FilledDocument.ISO_DATE.test(input.value) ||
					DateValue.parse(input.value) === null
				) {
					throw new DocumentInputError(`"${input.value}" is not a date (YYYY-MM-DD).`);
				}

				return;
			case 'image':
				FilledDocument.assertAssetId(input.assetId);

				return;
			case 'signature':
				FilledDocument.assertAssetId(input.assetId);

				if (Number.isNaN(Date.parse(input.signedAt))) {
					throw new DocumentInputError('A signature needs the time it was signed.');
				}
		}
	}

	private static assertAssetId(assetId: string): void {
		if (assetId.trim() === '') {
			throw new DocumentInputError('An image or signature needs an asset ID.');
		}
	}

	private static readInput(item: JsonReader): ElementInput {
		const kind = item.option('kind', ['text', 'date', 'image', 'signature'] as const);

		switch (kind) {
			case 'text':
			case 'date':
				return { kind, value: item.string('value') };
			case 'image':
				return { kind, assetId: item.string('assetId') };
			default:
				return { kind, assetId: item.string('assetId'), signedAt: item.string('signedAt') };
		}
	}

	private static readBox(item: JsonReader): IBox {
		const box = Box.parse(item.raw);

		if (!box) {
			throw new JsonFormatError('$.boxes', 'boxes with x, y, width and height');
		}

		return box.toJSON();
	}

	private static readRecord(item: JsonReader): IDeviceConfirmationRecord {
		return {
			elementId: item.string('elementId'),
			status: item.option('status', DEVICE_CONFIRMATION_STATUSES),
			at: item.string('at'),
			proof: item.nullableObject('proof')?.raw ?? null,
		};
	}
}
