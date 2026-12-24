import { UnicodeRange } from './unicode-range.model';

describe('UnicodeRange', () => {
	it('covers single characters, ranges and wildcards', () => {
		const range = UnicodeRange.parse('U+0000-00FF, U+0131, u+4??');

		expect(range?.covers(0x41)).toBe(true);
		expect(range?.covers(0x131)).toBe(true);
		expect(range?.covers(0x4a0)).toBe(true);
		expect(range?.covers(0x130)).toBe(false);
		expect(range?.covers(0x500)).toBe(false);
	});

	it('tells whether any of the characters is covered', () => {
		const cyrillic = UnicodeRange.parse('U+0400-045F');

		expect(cyrillic?.coversAny([0x41, 0x42])).toBe(false);
		expect(cyrillic?.coversAny([0x41, 0x416])).toBe(true);
	});

	it('refuses empty and invalid descriptors', () => {
		expect(UnicodeRange.parse('')).toBeNull();
		expect(UnicodeRange.parse('U+00FF-0000')).toBeNull();
		expect(UnicodeRange.parse('U+4??-4FF')).toBeNull();
		expect(UnicodeRange.parse('latin')).toBeNull();
	});

	it('writes itself back as a descriptor', () => {
		expect(String(UnicodeRange.parse(' U+0000-00FF ,U+0131'))).toBe('U+0000-00FF, U+0131');
	});
});
