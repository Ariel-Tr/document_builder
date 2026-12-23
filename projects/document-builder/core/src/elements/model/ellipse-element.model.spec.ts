import { SequentialIdGenerator } from '../../shared/model/sequential-id-generator.model';
import { ElementRegistry } from './element-registry.model';
import { EllipseElement } from './ellipse-element.model';

describe('EllipseElement', () => {
	it('is an outlined shape without corners the filler does not fill', () => {
		const ellipse = ElementRegistry.withBuiltIns(new SequentialIdGenerator('el')).create(
			'ellipse',
		);

		expect(ellipse).toBeInstanceOf(EllipseElement);
		expect(ellipse.props).toMatchObject({ strokeWidth: 1, fillColor: null });
		expect(ellipse.props).not.toHaveProperty('cornerRadius');
		expect(ellipse.isFillable()).toBe(false);
	});
});
