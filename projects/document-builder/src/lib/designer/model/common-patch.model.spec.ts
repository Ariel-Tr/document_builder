import { ElementRegistry } from 'document-builder/core';
import { CommonPatch } from './common-patch.model';

describe('CommonPatch', () => {
	const common = {
		...ElementRegistry.withBuiltIns().create('text').common,
		label: 'Title',
		opacity: 0.5,
		tabOrder: 2,
	};

	it('reads each common key, and nothing for other keys', () => {
		for (const key of CommonPatch.KEYS) {
			expect(CommonPatch.value(common, key), key).toBe(common[key as keyof typeof common]);
		}

		expect(CommonPatch.value(common, 'text')).toBeNull();
	});

	it('writes each common key from a value of its type', () => {
		expect(CommonPatch.from('label', 'Name')).toEqual({ label: 'Name' });
		expect(CommonPatch.from('color', '#ff0000')).toEqual({ color: '#ff0000' });
		expect(CommonPatch.from('opacity', 0.2)).toEqual({ opacity: 0.2 });
		expect(CommonPatch.from('rotation', 90)).toEqual({ rotation: 90 });
		expect(CommonPatch.from('tabOrder', 3)).toEqual({ tabOrder: 3 });
		expect(CommonPatch.from('tabOrder', null)).toEqual({ tabOrder: null });
		expect(CommonPatch.from('required', true)).toEqual({ required: true });
		expect(CommonPatch.from('fillerMovable', false)).toEqual({ fillerMovable: false });
	});

	it('refuses a value of the wrong type or an unknown key', () => {
		expect(CommonPatch.from('opacity', 'half')).toBeNull();
		expect(CommonPatch.from('label', 3)).toBeNull();
		expect(CommonPatch.from('required', 'yes')).toBeNull();
		expect(CommonPatch.from('label', null)).toBeNull();
		expect(CommonPatch.from('text', 'Hello')).toBeNull();
	});
});
