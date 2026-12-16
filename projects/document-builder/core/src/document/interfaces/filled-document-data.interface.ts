import { ElementInput } from '../../elements/types/element-input.type';
import { IDeviceConfirmationRecord } from '../../host/interfaces/device-confirmation-record.interface';
import { IBox } from '../../shared/interfaces/box.interface';
import { JsonObject } from '../../shared/types/json-object.type';
import { DocumentStatus } from '../types/document-status.type';

/** A filled document as the host stores it. */
export interface IFilledDocumentData {
	readonly schemaVersion: number;
	readonly id: string;
	readonly templateId: string;
	/** The template version it was filled from. */
	readonly templateVersion: number;
	readonly status: DocumentStatus;
	/** The host data it was filled with. */
	readonly data: JsonObject;
	/** The filler's values, by element ID. */
	readonly inputs: Readonly<Record<string, ElementInput>>;
	/** New positions of filler-movable elements, by element ID. */
	readonly boxes: Readonly<Record<string, IBox>>;
	readonly confirmations: readonly IDeviceConfirmationRecord[];
	/** ISO timestamps. */
	readonly createdAt: string;
	readonly completedAt: string | null;
}
