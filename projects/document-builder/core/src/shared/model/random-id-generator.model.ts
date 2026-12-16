import { IIdGenerator } from '../interfaces/id-generator.interface';

/** UUID v4 IDs from the platform's crypto API. */
export class RandomIdGenerator implements IIdGenerator {
	next(): string {
		return globalThis.crypto.randomUUID();
	}
}
