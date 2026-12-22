import { SequentialIdGenerator } from '../../shared/model/sequential-id-generator.model';
import { ElementRegistry } from './element-registry.model';
import { RectangleElement } from './rectangle-element.model';

describe('RectangleElement', () => {
	it('is an outlined shape with square corners the filler does not fill', () => {
		const rectangle = ElementRegistry.withBuiltIns(new SequentialIdGenerator('el')).create(
			'rectangle',
		);

		expect(rectangle).toBeInstanceOf(RectangleElement);
		expect(rectangle.props).toMatchObject({ strokeWidth: 1, cornerRadius: 0, fillColor: null });
		expect(rectangle.isFillable()).toBe(false);
	});
});
