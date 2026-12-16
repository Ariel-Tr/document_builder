import { JsonFormatError } from './json-format-error.model';
import { JsonReader } from './json-reader.model';

describe('JsonReader', () => {
	const reader = JsonReader.from({
		name: 'Invoice',
		count: 2,
		flag: true,
		missingValue: null,
		kind: 'b',
		nested: { city: 'Cape Town' },
		items: [{ id: 'a' }, { id: 'b' }],
		map: { one: { id: '1' } },
	});

	it('reads typed values', () => {
		expect(reader.string('name')).toBe('Invoice');
		expect(reader.number('count')).toBe(2);
		expect(reader.boolean('flag')).toBe(true);
		expect(reader.nullableString('missingValue')).toBeNull();
		expect(reader.nullableNumber('absent')).toBeNull();
		expect(reader.option('kind', ['a', 'b'])).toBe('b');
		expect(reader.object('nested').string('city')).toBe('Cape Town');
		expect(reader.objects('items').map((item) => item.string('id'))).toEqual(['a', 'b']);
		expect(reader.objects('absent')).toEqual([]);
		expect(reader.entries('map').map(([key, item]) => `${key}:${item.string('id')}`)).toEqual([
			'one:1',
		]);
	});

	it('names the exact path of a bad value', () => {
		expect(() => reader.number('name')).toThrow(new JsonFormatError('$.name', 'a number'));
		expect(() => reader.option('kind', ['x'])).toThrow(JsonFormatError);
		expect(() => reader.objects('name')).toThrow('$.name');
		expect(() => JsonReader.from({ items: [1] }).objects('items')).toThrow('$.items[0]');
	});

	it('only accepts plain objects at the root', () => {
		expect(() => JsonReader.from([])).toThrow(JsonFormatError);
		expect(() => JsonReader.from('text')).toThrow(JsonFormatError);
		expect(JsonReader.isObject({})).toBe(true);
		expect(JsonReader.isObject(null)).toBe(false);
	});
});
