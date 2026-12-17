import { IElementCommon, PropertyValue } from 'document-builder/core';

/**
 * Reads and writes the common element state (`IElementCommon`) by key, for the
 * properties panel, which edits common state and props through the same rows.
 */
export class CommonPatch {
	static readonly KEYS: ReadonlySet<string> = new Set([
		'label',
		'color',
		'opacity',
		'rotation',
		'required',
		'fillerMovable',
		'tabOrder',
	]);

	static value(common: IElementCommon, key: string): PropertyValue {
		switch (key) {
			case 'label':
				return common.label;
			case 'color':
				return common.color;
			case 'opacity':
				return common.opacity;
			case 'rotation':
				return common.rotation;
			case 'required':
				return common.required;
			case 'fillerMovable':
				return common.fillerMovable;
			case 'tabOrder':
				return common.tabOrder;
			default:
				return null;
		}
	}

	/** A patch setting `key` to `value`, or `null` when the value has the wrong type. */
	static from(key: string, value: PropertyValue): Partial<IElementCommon> | null {
		if (typeof value === 'string') {
			return CommonPatch.fromString(key, value);
		}

		if (typeof value === 'number') {
			return CommonPatch.fromNumber(key, value);
		}

		if (typeof value === 'boolean') {
			return CommonPatch.fromBoolean(key, value);
		}

		if (value === null && key === 'tabOrder') {
			return { tabOrder: null };
		}

		return null;
	}

	private static fromString(key: string, value: string): Partial<IElementCommon> | null {
		switch (key) {
			case 'label':
				return { label: value };
			case 'color':
				return { color: value };
			default:
				return null;
		}
	}

	private static fromNumber(key: string, value: number): Partial<IElementCommon> | null {
		switch (key) {
			case 'opacity':
				return { opacity: value };
			case 'rotation':
				return { rotation: value };
			case 'tabOrder':
				return { tabOrder: value };
			default:
				return null;
		}
	}

	private static fromBoolean(key: string, value: boolean): Partial<IElementCommon> | null {
		switch (key) {
			case 'required':
				return { required: value };
			case 'fillerMovable':
				return { fillerMovable: value };
			default:
				return null;
		}
	}
}
