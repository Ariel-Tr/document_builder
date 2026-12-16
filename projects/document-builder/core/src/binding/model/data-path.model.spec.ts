import { DataPath } from './data-path.model';
import { InvalidDataPathError } from './invalid-data-path-error.model';

describe('DataPath', () => {
	const data = {
		client: { name: 'Ada', address: { city: 'Cape Town' } },
		lines: [{ amount: 10 }, { amount: 20 }],
	};

	it('reads nested values and array items', () => {
		expect(DataPath.parse('client.address.city').read(data)).toBe('Cape Town');
		expect(DataPath.parse('lines.1.amount').read(data)).toBe(20);
		expect(DataPath.parse('client').read(data)).toEqual(data.client);
	});

	it('returns undefined for missing steps', () => {
		expect(DataPath.parse('client.phone').read(data)).toBeUndefined();
		expect(DataPath.parse('lines.5.amount').read(data)).toBeUndefined();
		expect(DataPath.parse('client.name.first').read(data)).toBeUndefined();
	});

	it('never reads inherited properties', () => {
		expect(DataPath.parse('client.constructor').read(data)).toBeUndefined();
		expect(DataPath.parse('client.toString').read(data)).toBeUndefined();
	});

	it('rejects malformed paths', () => {
		for (const path of [
			'',
			'client.',
			'.client',
			'client..name',
			'client name',
			'a-b',
			'__proto__',
			'a.__proto__',
		]) {
			expect(DataPath.isValid(path)).toBe(false);
			expect(() => DataPath.parse(path)).toThrow(InvalidDataPathError);
		}

		expect(DataPath.parse('$value._x.0').toString()).toBe('$value._x.0');
	});
});
