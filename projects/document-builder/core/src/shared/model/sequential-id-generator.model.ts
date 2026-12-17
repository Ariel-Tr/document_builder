import { IIdGenerator } from '../interfaces/id-generator.interface';

/** Predictable IDs (`id-1`, `id-2`, …) for tests and examples. */
export class SequentialIdGenerator implements IIdGenerator {
	private count = 0;

	constructor(private readonly prefix = 'id') {}

	next(): string {
		this.count += 1;

		return `${this.prefix}-${this.count}`;
	}
}
