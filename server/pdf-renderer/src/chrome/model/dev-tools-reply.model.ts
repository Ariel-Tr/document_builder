import { DevToolsError } from './dev-tools-error.model.ts';

/** A DevTools answer or event payload, read field by field with checks. */
export class DevToolsReply {
	private readonly value: Readonly<Record<string, unknown>>;

	constructor(value: unknown) {
		if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
			this.value = value as Readonly<Record<string, unknown>>;
		} else {
			this.value = {};
		}
	}

	string(key: string): string {
		const field = this.value[key];

		if (typeof field !== 'string') {
			throw new DevToolsError(`Expected "${key}" to be text in the DevTools answer.`);
		}

		return field;
	}

	number(key: string): number {
		const field = this.value[key];

		if (typeof field !== 'number') {
			throw new DevToolsError(`Expected "${key}" to be a number in the DevTools answer.`);
		}

		return field;
	}

	reply(key: string): DevToolsReply {
		return new DevToolsReply(this.value[key]);
	}

	has(key: string): boolean {
		return key in this.value;
	}
}
