import { ElementInput } from '../../elements/types/element-input.type';
import { IDeviceConfirmationRecord } from '../../host/interfaces/device-confirmation-record.interface';
import { IBox } from '../../shared/interfaces/box.interface';
import { JsonObject } from '../../shared/types/json-object.type';
import { DocumentStatus } from '../types/document-status.type';

export interface IFilledDocumentInit {
	readonly id: string;
	readonly templateId: string;
	readonly templateVersion: number;
	readonly data: JsonObject;
	readonly createdAt: string;
	readonly status?: DocumentStatus;
	readonly completedAt?: string | null;
	readonly inputs?: Readonly<Record<string, ElementInput>>;
	readonly boxes?: Readonly<Record<string, IBox>>;
	readonly confirmations?: readonly IDeviceConfirmationRecord[];
}
