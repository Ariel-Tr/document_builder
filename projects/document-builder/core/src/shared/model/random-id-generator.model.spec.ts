import { RandomIdGenerator } from './random-id-generator.model';

describe('RandomIdGenerator', () => {
	it('makes distinct version 4 UUIDs', () => {
		const ids = new RandomIdGenerator();
		const made = new Set(Array.from({ length: 50 }, () => ids.next()));

		expect(made.size).toBe(50);

		for (const id of made) {
			expect(id).toMatch(
				/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
			);
		}
	});
});
