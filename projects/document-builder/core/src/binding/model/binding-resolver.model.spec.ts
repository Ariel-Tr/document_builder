import { BindingResolver } from './binding-resolver.model';

describe('BindingResolver', () => {
	const resolver = new BindingResolver({
		client: { name: 'Ada', vip: true },
		total: 1250.5,
		tags: ['a', 'b'],
	});

	it('finds unique, valid token paths in order', () => {
		expect(
			BindingResolver.tokens(
				'{{ client.name }} owes {{total}} ({{client.name}}) {{bad path}} {{}}',
			),
		).toEqual(['client.name', 'total']);
	});

	it('fills tokens, leaving missing values, objects and lists empty', () => {
		expect(resolver.resolveText('Dear {{client.name}}, you owe {{ total }}.')).toBe(
			'Dear Ada, you owe 1250.5.',
		);
		expect(
			resolver.resolveText('[{{client.phone}}][{{client}}][{{tags}}][{{client.vip}}]'),
		).toBe('[][][][true]');
	});

	it('resolves single paths', () => {
		expect(resolver.resolve('client.name')).toBe('Ada');
		expect(resolver.resolve('not a path')).toBeUndefined();
	});
});
