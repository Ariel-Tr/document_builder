import { SequentialIdGenerator } from '../../shared/model/sequential-id-generator.model';
import { DEFAULT_ELEMENT_COMMON } from '../data/default-element-common.data';
import { DocumentElement } from './document-element.model';
import { ElementRegistry } from './element-registry.model';

describe('DocumentElement', () => {
	const registry = ElementRegistry.withBuiltIns(new SequentialIdGenerator('el'));

	it('cleans common state from untrusted input', () => {
		const common = DocumentElement.sanitiseCommon(
			{
				box: { x: 95, y: 10, width: 20, height: 5 },
				rotation: -90.456,
				color: '#FFF',
				opacity: 4,
				label: 7,
				required: 'true',
				fillerMovable: true,
				movableArea: { x: -10, y: 0, width: 50, height: 50 },
				tabOrder: 2.5,
			},
			DEFAULT_ELEMENT_COMMON,
		);

		expect(common).toEqual({
			box: { x: 80, y: 10, width: 20, height: 5 },
			rotation: 269.54,
			color: '#fff',
			opacity: 1,
			label: '',
			required: false,
			fillerMovable: true,
			movableArea: { x: 0, y: 0, width: 50, height: 50 },
			tabOrder: null,
		});
	});

	it('returns the replaced values so a change can be undone', () => {
		const element = registry.create('text', { props: { text: 'Before' } });

		const previousCommon = element.updateCommon({ opacity: 0.5, label: undefined });
		const previousProps = element.updateProps({ text: 'After', fontSize: 1000 });

		expect(previousCommon).toEqual({ opacity: 1 });
		expect(previousProps).toEqual({ text: 'Before', fontSize: 11 });
		expect(element.common.opacity).toBe(0.5);
		expect(element.props['fontSize']).toBe(144);

		element.updateCommon(previousCommon);
		element.updateProps(previousProps);

		expect(element.common.opacity).toBe(1);
		expect(element.props['text']).toBe('Before');
	});

	it('serialises to plain data', () => {
		const element = registry.create('rectangle', {
			id: 'r-1',
			box: { x: 1, y: 2, width: 3, height: 4 },
		});

		expect(element.toData()).toMatchObject({
			id: 'r-1',
			type: 'rectangle',
			box: { x: 1, y: 2, width: 3, height: 4 },
			props: { fillColor: null, strokeWidth: 1, strokeStyle: 'solid', cornerRadius: 0 },
		});
	});
});
