import { RandomIdGenerator } from './random-id-generator.model';
import { SequentialIdGenerator } from './sequential-id-generator.model';

describe('ID generators', () => {
	it('counts up with a prefix', () => {
		const ids = new SequentialIdGenerator('el');

		expect([ids.next(), ids.next()]).toEqual(['el-1', 'el-2']);
	});

	it('creates unique random IDs', () => {
		const ids = new RandomIdGenerator();

		expect(ids.next()).not.toBe(ids.next());
	});
});
